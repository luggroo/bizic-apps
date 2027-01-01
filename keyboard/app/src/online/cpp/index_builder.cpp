// Loaded in the update job process only. No JNI calls or allocations on a key event.
#include <jni.h>
#include "lexicon.hpp"
#include "mapped_index.hpp"
#include <cerrno>
#include <fcntl.h>
#include <stdexcept>
#include <unistd.h>

namespace {
std::string readBytes(JNIEnv* env, jbyteArray array) {
    if (!array) throw std::runtime_error("Missing table");
    std::string data(env->GetArrayLength(array), '\0');
    if (!data.empty()) env->GetByteArrayRegion(array, 0, data.size(), reinterpret_cast<jbyte*>(data.data()));
    if (env->ExceptionCheck()) throw std::runtime_error("Cannot read table");
    return data;
}
}

extern "C" JNIEXPORT void JNICALL
Java_biz_tujia_ime_IndexInstaller_compile(JNIEnv* env, jclass, jbyteArray filename,
        jbyteArray first, jbyteArray second, jbyteArray grams, jbyteArray syllables,
        jbyteArray senses, jbyteArray hand, jbyteArray glosses) {
    try {
        const auto path = readBytes(env, filename);
        std::string bytes;
        {
            tujia::Lexicon source(readBytes(env, first) + readBytes(env, second), readBytes(env, grams),
                readBytes(env, syllables), readBytes(env, senses), readBytes(env, hand), readBytes(env, glosses));
            bytes = source.pack();
        }
        // Only a private, newly created temporary file is ever writable.
        int fd = open(path.c_str(), O_WRONLY | O_CLOEXEC | O_NOFOLLOW);
        if (fd < 0) throw std::runtime_error("Cannot open temporary image");
        size_t total = 0;
        while (total < bytes.size()) {
            auto n = write(fd, bytes.data() + total, bytes.size() - total);
            if (n < 0 && errno == EINTR) continue;
            if (n <= 0) break;
            total += static_cast<size_t>(n);
        }
        bool complete = total == bytes.size() && !fsync(fd);
        if (close(fd) || !complete) throw std::runtime_error("Incomplete index write");
        std::string().swap(bytes);
        // Verify version, checksum and tables before making this generation visible.
        tujia::Lexicon verified(tujia::mapIndex(path.c_str()));
    } catch (const std::exception& error) {
        if (!env->ExceptionCheck()) env->ThrowNew(env->FindClass("java/io/IOException"), error.what());
    }
}
