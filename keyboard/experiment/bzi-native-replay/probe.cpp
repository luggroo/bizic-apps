// Independent host test bridge: public C ABI + production-equivalent mmap.
#include "tujia_core.cpp"
#include <algorithm>
#include <array>
#include <chrono>
#include <fstream>
#include <iomanip>
#include <iostream>
#include <map>
#include <iterator>
#include <sstream>
#include <stdexcept>
#include <fcntl.h>
#include <sys/mman.h>
#include <sys/stat.h>
#include <unistd.h>
#include <openssl/sha.h>

using Clock=std::chrono::steady_clock;
double elapsed(Clock::time_point t){return std::chrono::duration<double,std::micro>(Clock::now()-t).count();}
std::string read(const std::string& path) {
    std::ifstream f(path,std::ios::binary);
    if(!f)throw std::runtime_error("cannot read "+path);
    return {std::istreambuf_iterator<char>(f),{}};
}
std::string unhex(const std::string& hex) {
    if(hex.size()%2) throw std::runtime_error("invalid hex");
    auto digit=[](char c){ return c>='a'? c-'a'+10: c-'0'; };
    std::string data;
    for(size_t i=0;i<hex.size();i+=2)data.push_back(static_cast<char>(digit(hex[i])*16+digit(hex[i+1])));
    return data;
}
void intField(std::string& data,long long n){
    auto v=static_cast<uint64_t>(n);
    for(int k=0;k<8;++k){data.push_back(static_cast<char>(v&255)); v>>=8;}
}
void stringField(std::string& data,const std::string& s){intField(data,s.size());data+=s;}
void ptrField(std::string& data,const char* p) {
    intField(data,p!=nullptr);
    if(p)stringField(data,p);
}
std::string sha(const std::string& bytes){
    unsigned char digest[SHA256_DIGEST_LENGTH]; SHA256(reinterpret_cast<const unsigned char*>(bytes.data()),bytes.size(),digest);
    std::ostringstream s; s<<std::hex<<std::setfill('0'); for(auto b:digest)s<<std::setw(2)<<unsigned(b);return s.str();
}
// JNI mapLexicon follows exactly this aligned extent logic.
TJIWords* openExtent(const char* path,off_t offset,size_t length) {
    int fd=open(path,O_RDONLY|O_CLOEXEC);
    if(fd<0)throw std::runtime_error("open");
    struct stat st{}; const long page=sysconf(_SC_PAGESIZE);
    if(page<=0 || fstat(fd,&st) || !S_ISREG(st.st_mode) || offset<0 || !length ||
       length>UINT32_MAX || offset>st.st_size || length>static_cast<uint64_t>(st.st_size-offset)) {
        close(fd);throw std::runtime_error("invalid extent");
    }
    size_t skip=offset%page,span=skip+length;
    void* base=mmap(nullptr,span,PROT_READ,MAP_PRIVATE,fd,offset-skip);
    close(fd); if(base==MAP_FAILED)throw std::runtime_error("mmap");
    std::shared_ptr<const char> data(static_cast<const char*>(base)+skip,[base,span](const char*){munmap(base,span);});
    return new TJIWords{tujia::Lexicon(tujia::Lexicon::Image{std::move(data),length})};
}
void memory(const char* tag){
    std::cerr<<"mem "<<tag;
    std::map<std::string,long> values;
    for(auto path:{"/proc/self/smaps_rollup","/proc/self/status"}) {
        std::ifstream f(path);std::string line;
        while(std::getline(f,line)){
            auto colon=line.find(':');if(colon==std::string::npos)continue;
            auto name=line.substr(0,colon);
            if(name=="Rss"||name=="Pss"||name=="Pss_File"||name=="Private_Dirty"||name=="Private_Clean"||name=="VmHWM"||name=="VmRSS")
                values[name]=std::stol(line.substr(colon+1));
        }
    }
    for(auto& kv:values)std::cerr<<' '<<kv.first<<'='<<kv.second;
    std::cerr<<'\n';
}
std::string choiceSignature(const TJIChoices* p) {
    // Include every visible ABI field, plus Android JNI-only extension fields.
    std::string out; intField(out,p!=nullptr);
    size_t n=tji_choices_count(p); intField(out,n);
    for(size_t i=0;i<n;++i){
        ptrField(out,tji_choice_text(p,i)); ptrField(out,tji_choice_meaning(p,i));ptrField(out,tji_choice_short_meaning(p,i));
        ptrField(out,tji_choice_lexeme_ids(p,i));ptrField(out,tji_choice_han_sense_id(p,i));ptrField(out,tji_choice_last_syllable(p,i));
        intField(out,tji_choice_plain_han_loan(p,i));intField(out,tji_choice_is_syllable(p,i));
        intField(out,tji_choice_kind(p,i));intField(out,tji_choice_consumed_utf16(p,i));
        size_t m=0;const int32_t* ranges=tji_choice_joined_han_ranges(p,i,&m);intField(out,m);
        for(size_t k=0;k<m;++k)intField(out,ranges[k]);
        // JNI exposes these and they are also serialized by session bridge.
        const auto& c=p->items[i];intField(out,c.handPrefixLength);intField(out,c.exactHandCompletion);intField(out,c.chineseReverse);
    }
    return out;
}
std::vector<std::string> split(const std::string& line){
    std::vector<std::string> out;size_t off=0,stop;
    while((stop=line.find('\t',off))!=std::string::npos){out.push_back(line.substr(off,stop-off));off=stop+1;}
    out.push_back(line.substr(off));return out;
}
struct Op{
    std::string op,key,h; int mode,style,flags,hand,caret,extensions,learn,extra;
};
std::vector<Op> loadOps(const std::string& file) {
    std::ifstream f(file);if(!f)throw std::runtime_error("ops file");
    std::vector<Op> ops;std::string line;
    while(std::getline(f,line)){
        auto x=split(line); if(x.size()!=11)throw std::runtime_error("op row field count "+std::to_string(x.size()));
        ops.push_back({x[0],unhex(x[1]),unhex(x[2]),std::stoi(x[3]),std::stoi(x[4]),std::stoi(x[5]),std::stoi(x[6]),std::stoi(x[7]),std::stoi(x[8]),std::stoi(x[9]),std::stoi(x[10])});
    }
    return ops;
}
std::string stateful(TJIWords* w,const std::string& ipa){
    std::unique_ptr<TJISession,decltype(&tji_session_close)> s(tji_session_open(w,ipa.c_str()),tji_session_close);
    if(!s)throw std::runtime_error("session open");
    std::string out;
    auto query=[&](const char* text,int output=1,int intent=0,int hand=0,int caret=-1,int dialects=3,int learn=1,std::string commitId=""){
        const char* p=tji_session_query(s.get(),text,0,output,intent,0,hand,caret,dialects,1,learn);
        ptrField(out,p);
        size_t commit=s->menu.size();
        if(commitId.empty()&&!s->menu.empty())commit=0;
        else for(size_t i=0;i<s->menu.size();++i)if(s->menu[i].lexemeIds==commitId){commit=i;break;}
        intField(out,commit<s->menu.size()?tji_session_commit(s.get(),commit):0);
        ptrField(out,tji_session_history(s.get()));
    };
    query("ngaf",1,0,0,-1,3,1,"w1585");query("yer",1,0,0,-1,3,1,"w2548");query("gaf",1,0,0,-1,3,1,"w684");
    query("mairou",1,0,0,-1,3,1,"w2059 w1411");query("mairou");query("gaf",1,0,0,-1,3,1,"w685");
    intField(out,tji_session_add_phrase(s.get(),"XXQa","原样🌲"));query("xxqa");
    intField(out,tji_session_reset(s.get(),"w1585 w2548"));
    query("gaf-ji-liao");query("chirou",2);query("ngafyergaf",0);query("𠀀前吃肉后",1,2,1,5);
    query("ga\u0301xx",1,0,0,3);query("ga\u0301xx",1,0,0,2);query("𠀀后",1,0,0,1);
    query("kha~35",3);query("a²¹dʑe⁵⁵",2,7,0,-1,2);query("a²¹dʑe⁵⁵",2,7,0,-1,1);
    query("ma²",2,7);query("\xed\xa0\x80");query("\xc0\xaf");
    intField(out,tji_session_commit(s.get(),999999));
    return out;
}
double pct(std::vector<double>& v,double p){if(v.empty())return 0;std::sort(v.begin(),v.end());return v[static_cast<size_t>((v.size()-1)*p)];}
int main(int argc,char**argv){
  try{
    // mode apk-or-bzi offset length operation-file IPA-file handwriting-IPA
    if(argc!=8){std::cerr<<"usage verify|perf|startup path offset length ops ipa handipa\n";return 2;}
    const std::string run=argv[1];bool verifying=run=="verify";
    memory("pre"); auto t0=Clock::now();
    std::unique_ptr<TJIWords,decltype(&tji_words_close)> w(openExtent(argv[2],std::stoll(argv[3]),std::stoull(argv[4])),tji_words_close);
    auto open_us=elapsed(t0);
    auto t1=Clock::now();auto* first=tji_lookup_with_orthography(w.get(),"ngaf",0,1);auto first_us=elapsed(t1);
    size_t firstCount=tji_choices_count(first);tji_choices_close(first);
    std::cerr<<"startup open_us "<<open_us<<" first_us "<<first_us<<" first_count "<<firstCount<<'\n';memory("ready");
    if(run=="startup")return 0;
    auto ops=loadOps(argv[5]);const auto ipa=read(argv[6]),handipa=read(argv[7]);
    std::unique_ptr<TJISession,decltype(&tji_session_close)> sess(tji_session_open(w.get(),ipa.c_str()),tji_session_close);
    if(!sess)throw std::runtime_error("session open");
    std::map<std::string,std::vector<double>> times;
    std::map<std::string,size_t> counts,nonempty;
    std::vector<double> all;size_t no=0,total=0;
    for(const auto& op:ops){
        ++no;
        const auto* key=op.key.c_str();const auto* h=op.h.c_str();auto m=op.mode,y=op.style;
        int64_t scalar=0;bool isScalar=false;const char* js=nullptr;
        TJIChoices* c=nullptr; auto t=Clock::now();
        if(op.op=="lookup")c=tji_lookup_with_orthography(w.get(),key,m,y);
        else if(op.op=="reverse")c=tji_reverse_chinese_with_input(w.get(),key,m,y,h,op.hand,op.flags);
        else if(op.op=="handSuggestions")c=tji_handwriting_suggestions(w.get(),key,m,y);
        else if(op.op=="handWords")c=tji_handwritten_words(w.get(),key,m,y);
        else if(op.op=="handWordsExt")c=new TJIChoices{w->model.handwrittenWords(key,static_cast<tujia::Mode>(m),static_cast<tujia::Orthography>(y),true)};
        else if(op.op=="nextGlyph")c=tji_next_handwritten_glyphs(w.get(),key);
        else if(op.op=="scoreHand"){isScalar=true;scalar=tji_score_handwriting_prefix(w.get(),key);}
        else if(op.op=="handRead")c=new TJIChoices{w->model.handwritingReadings(key,static_cast<tujia::Orthography>(y),"")};
        else if(op.op=="nextWords")c=tji_next_words(w.get(),h,m,y);
        else if(op.op=="completion")c=tji_spelling_completions(w.get(),key,h,m,y);
        else if(op.op=="nextSyllables")c=tji_next_syllables_for_mode(w.get(),key,m,y);
        else if(op.op=="space")c=new TJIChoices{w->model.spellingOnSpace(key,static_cast<tujia::Orthography>(y))};
        else if(op.op=="sess") {
            if(!tji_session_reset(sess.get(),h))throw std::runtime_error("reset");
            js=tji_session_query(sess.get(),key,m,y,op.extra,op.flags,op.hand,op.caret,3,op.extensions,op.learn);
        } else throw std::runtime_error("unknown op "+op.op);
        auto micros=elapsed(t), n=double(c?tji_choices_count(c):op.op=="sess"?sess->menu.size():isScalar?scalar!=0:0);
        times[op.op].push_back(micros);all.push_back(micros);counts[op.op]+=static_cast<size_t>(n);nonempty[op.op]+=n>0;total+=static_cast<size_t>(n);
        if(verifying){
            std::string sig;
            if(op.op=="sess"){ptrField(sig,js);ptrField(sig,tji_session_history(sess.get()));}
            else if(isScalar)intField(sig,scalar);
            else sig=choiceSignature(c);
            std::cout<<no<<'\t'<<op.op<<'\t'<<static_cast<size_t>(n)<<'\t'<<sha(sig)<<'\n';
        }
        tji_choices_close(c);
        if(no==ops.size()/2)memory("half");
    }
    memory("end");
    // Stateful, identity-sensitive editor trace also exercises commits and learning.
    auto sessionTrace=stateful(w.get(),ipa);
    if(verifying)std::cout<<"stateful\t"<<sha(sessionTrace)<<"\n";
    else std::cerr<<"stateful_sha "<<sha(sessionTrace)<<'\n';
    auto print=[&](const std::string& name,std::vector<double>& v){
        std::cerr<<"timing "<<name<<" count "<<v.size()<<" nonempty "<<nonempty[name]<<" candidates "<<counts[name]
                 <<" p50_us "<<pct(v,.50)<<" p95_us "<<pct(v,.95)<<" p99_us "<<pct(v,.99)<<" max_us "<<v.back()<<'\n';
    };
    for(auto& kv:times)print(kv.first,kv.second);
    counts["all"]=total;for(auto &kv:nonempty)if(kv.first!="all")nonempty["all"]+=kv.second;
    print("all",all);return 0;
  }catch(const std::exception& e){std::cerr<<"error: "<<e.what()<<"\n";return 1;}
}
