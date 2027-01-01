#!/usr/bin/env python3
"""Run once from the keyboard directory of QA 924b76dc, in a disposable checkout."""
from pathlib import Path
header = r'''#pragma once
#if defined(BIZIC_PACKED) && !defined(BIZIC_INDEX_BUILDER) && (defined(__ANDROID__) || defined(BIZIC_AUDIT_HOST))
#include <malloc.h>
#include <cstdio>
#include <cstring>
#include <cstdlib>
#include <cerrno>
#include <ctime>
#ifdef __ANDROID__
#include <android/log.h>
#endif
namespace bizic_native_audit {
inline long long clockNs() noexcept {
    struct timespec t{};
    clock_gettime(CLOCK_MONOTONIC,&t);
    return static_cast<long long>(t.tv_sec)*1000000000LL+t.tv_nsec;
}
inline long field(const char *line) noexcept {
    const char *value = std::strchr(line, ':');
    return value ? std::strtol(value+1,nullptr,10) : -1;
}
inline void capture(const char *stage, bool details=false) noexcept {
    const int saved_errno = errno;
    const auto start=clockNs();
#ifdef __ANDROID__
    auto m = mallinfo();
#else
    auto m = mallinfo2();
#endif
    long pss=-1,anon=-1,file=-1,rss=-1,dirty=-1,nativePss=-1,nativeDirty=-1,hwm=-1;
    char line[1024], buf[8192];
    if (FILE *f = std::fopen("/proc/self/smaps_rollup","r")) {
        std::setvbuf(f,buf,_IOFBF,sizeof buf);
        while (std::fgets(line,sizeof line,f)) {
            if (!std::strncmp(line,"Pss:",4)) pss=field(line);
            else if (!std::strncmp(line,"Pss_Anon:",9)) anon=field(line);
            else if (!std::strncmp(line,"Pss_File:",9)) file=field(line);
            else if (!std::strncmp(line,"Rss:",4)) rss=field(line);
            else if (!std::strncmp(line,"Private_Dirty:",14)) dirty=field(line);
        }
        std::fclose(f);
    }
    if (FILE *f = std::fopen("/proc/self/status","r")) {
        std::setvbuf(f,buf,_IOFBF,sizeof buf);
        while (std::fgets(line,sizeof line,f)) {
            if (!std::strncmp(line,"VmHWM:",6)) {hwm=field(line);break;}
        }
        std::fclose(f);
    }
    if (details) {
        if (FILE *f=std::fopen("/proc/self/smaps","r")) {
            std::setvbuf(f,buf,_IOFBF,sizeof buf);
            bool native=false;
            while (std::fgets(line,sizeof line,f)) {
                const auto n=std::strspn(line,"0123456789abcdefABCDEF");
                if (n && line[n]=='-') {
                    native = std::strstr(line,"[anon:libc_malloc") || std::strstr(line,"[anon:scudo") ||
                        std::strstr(line,"[anon:GWP-ASan") || std::strstr(line,"[heap]");
                    if (native && nativePss<0) nativePss=nativeDirty=0;
                } else if (native && !std::strncmp(line,"Pss:",4)) nativePss+=field(line);
                else if (native && !std::strncmp(line,"Private_Dirty:",14)) nativeDirty+=field(line);
            }
            std::fclose(f);
        }
    }
    const auto sampleNs=clockNs()-start;
#ifdef __ANDROID__
    __android_log_print(ANDROID_LOG_INFO,"BizicAudit",
#else
    std::fprintf(stderr,
#endif
        "native stage=%s allocated=%llu arena=%llu mapped=%llu free=%llu pss_kb=%ld anon_kb=%ld file_kb=%ld rss_kb=%ld dirty_kb=%ld scudo_pss_kb=%ld scudo_dirty_kb=%ld hwm_kb=%ld at_ns=%lld sample_ns=%lld\n",
        stage,static_cast<unsigned long long>(m.uordblks),static_cast<unsigned long long>(m.arena),
        static_cast<unsigned long long>(m.hblkhd),static_cast<unsigned long long>(m.fordblks),
        pss,anon,file,rss,dirty,nativePss,nativeDirty,hwm,start,sampleNs);
    errno=saved_errno;
}
} // namespace bizic_native_audit
#define BIZIC_AUDIT_STAGE(...) ::bizic_native_audit::capture(__VA_ARGS__)
#else
#define BIZIC_AUDIT_STAGE(...) ((void)0)
#endif
'''
src=Path('shared/src')
cmake=Path('shared/CMakeLists.txt')
jni=Path('app/src/main/cpp/jni.cpp')
cpp=src/'lexicon.cpp'
inc=src/'lexicon_packed.inc'
def add(lines,marker,name,before=False,detail=False):
    if lines.count(marker)!=1: raise RuntimeError(f'Expected unique line {marker!r}')
    i=lines.index(marker)
    indent=marker[:len(marker)-len(marker.lstrip())]
    args='true' if detail else 'false'
    lines.insert(i+int(not before),f'{indent}BIZIC_AUDIT_STAGE("{name}", {args});')
def patch():
    cc=cpp.read_text()
    if '#include "bizic_native_audit.hpp"' in cc: raise RuntimeError('Already instrumented')
    c=cmake.read_text()
    key='        target_compile_definitions(tujia_core PRIVATE BIZIC_PACKED=1)'
    assert c.count(key)==1
    c=c.replace(key,key+'\n        target_link_libraries(tujia_core PRIVATE log)')
    j=jni.read_text().splitlines()
    add(j,'        void* base = mmap(nullptr, span, PROT_READ, MAP_PRIVATE, fd, offset - skip);','before_mmap',True,True)
    add(j,'        if (base == MAP_FAILED) throw std::runtime_error("Cannot map dictionary");','after_mmap')
    add(j,'        auto value = std::make_unique<tujia::Lexicon>(tujia::Lexicon::Image{std::move(data), static_cast<size_t>(length)});','native_ready',detail=True)
    x=inc.read_text().splitlines()
    add(x,'    Reader header{body};','before_crc')
    add(x,'    auto pool = header.block();','after_crc',True,True)
    add(x,'    entries.pool = pool;','entry_views')
    if '    chineseWords.rows.read(r);' in x:
        add(x,'    chineseWords.rows.read(r);','chinese_word_slots')
    else:
        i=x.index('    chineseKeys.load(r, chineseWords.size());')
        x.insert(i-2,'    BIZIC_AUDIT_STAGE("chinese_word_slots");')
    add(x,'    markedPrefixes.load(r, entries.size(), &markedWords);','literal_indexes')
    add(x,'    loadVariants(r, nasalChinese, chineseWords.size());','variant_indexes')
    add(x,'    loadInitials(r, variantInitials, entries.size());','variant_initials')
    add(x,'        // Validate the indices against the actual count following the list.','hand_readings',True)
    add(x,'        h.words.load(r, [&entries](Reader row, size_t) {','hand_initials',True,True)
    add(x,'    PackedHand::load(r, handwriting, entries);','hand_slots')
    add(x,'    lexicalIds.load(r, pool, entries.size());','word_views')
    add(x,'    for (auto map : {&partsOfSpeech, &accents, &contextForms}) {','standard_han',True)
    add(x,'    for (auto n = r.count(); n; --n) verbIds.emplace(pooled(r, pool));','context_and_verbs')
    add(x,'    glossEntries.load(r, pool, entries.size());','gloss_views')
    add(x,'        c.maxFirst_ = r.bounded(UINT32_MAX);','chinese_lookup_views')
    add(x,'        c.readings.reserve(count);','chinese_syllables',True)
    add(x,'        c.packedGlosses.reserve(count);','chinese_reading_reserve')
    add(x,'    PackedChinese::load(r, chinesePronunciations, pool);','chinese_readings',detail=True)
    i=x.index('        auto& arcs = ngrams[pooled(r, pool)];')
    x.insert(i-1,'    BIZIC_AUDIT_STAGE("prediction_frequency");')
    i=x.index('        auto& arcs = syllableArcs[pooled(r, pool)];')
    x.insert(i-1,'    BIZIC_AUDIT_STAGE("ngrams");')
    i=x.index('        auto& sense = syllableSenses[pooled(r, pool)];')
    x.insert(i-1,'    BIZIC_AUDIT_STAGE("syllable_arcs");')
    i=len(x)-1-x[::-1].index('    r.finish();')
    x.insert(i+1,'    BIZIC_AUDIT_STAGE("syllable_senses");')
    (src/'bizic_native_audit.hpp').write_text(header)
    inc.write_text('\n'.join(x)+'\n')
    cmake.write_text(c)
    include='#include "bizic_native_audit.hpp"\n'
    cpp.write_text(include+cc)
    jni.write_text(include+'\n'.join(j)+'\n')
if __name__=='__main__': patch()
