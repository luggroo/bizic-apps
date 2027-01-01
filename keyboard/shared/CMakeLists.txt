cmake_minimum_required(VERSION 3.22.1)
project(tujia_core LANGUAGES CXX)

set(core_sources src/edit.cpp src/lexicon.cpp src/strokes.cpp src/tujia_core.cpp)
if(ANDROID)
    add_library(tujia_core SHARED ${core_sources} ../app/src/main/cpp/jni.cpp)
    if(BIZIC_ANDROID_MAPPED)
        target_compile_definitions(tujia_core PRIVATE BIZIC_PACKED=1)
    endif()
    if(BIZIC_DEVICE_CONVERTER)
        # Isolate the compiler from IME lookups and avoid loading it at keyboard startup.
        add_library(bizic_builder SHARED src/lexicon.cpp ../app/src/online/cpp/index_builder.cpp)
        target_compile_definitions(bizic_builder PRIVATE BIZIC_PACKED=1 BIZIC_INDEX_BUILDER=1)
        target_compile_options(bizic_builder PRIVATE -O2 -fvisibility=hidden -fvisibility-inlines-hidden)
        target_link_options(bizic_builder PRIVATE "-Wl,--exclude-libs,ALL" "-Wl,-z,max-page-size=16384")
        target_include_directories(bizic_builder PRIVATE src)
        target_compile_features(bizic_builder PRIVATE cxx_std_17)
    endif()
    # Use the compact prefix storage independently of the experimental Session.
    option(BIZIC_ANDROID_COMPACT_PREFIXES "Use compact Android prefix indexes" ON)
    if(BIZIC_ANDROID_COMPACT_PREFIXES)
        target_compile_definitions(tujia_core PRIVATE BIZIC_ANDROID_COMPACT_PREFIXES=1)
    endif()
    if(BIZIC_EXPERIMENT AND CMAKE_BUILD_TYPE STREQUAL "Debug")
        target_sources(tujia_core PRIVATE src/session.cpp)
        target_compile_definitions(tujia_core PRIVATE BIZIC_EXPERIMENT=1)
    endif()
    # Use stable debug paths so the ELF build ID survives a change of checkout or SDK directory.
    get_filename_component(keyboard_root "${CMAKE_CURRENT_SOURCE_DIR}/.." ABSOLUTE)
    # Dictionary initialization and matching run on every Android ABI, including debug builds.
    target_compile_options(tujia_core PRIVATE -O2
        "-ffile-prefix-map=${keyboard_root}=."
        "-ffile-prefix-map=${CMAKE_ANDROID_NDK}=/android-ndk"
        "-fdebug-compilation-dir=.")
    # Only the core C and JNI interfaces are consumed outside this Android library.
    # Hide static libc++ symbols so the linker can discard its unused sections.
    target_link_options(tujia_core PRIVATE
        "-Wl,--exclude-libs,ALL"
        "-Wl,--gc-sections"
        "-Wl,-z,max-page-size=16384")
    install(TARGETS tujia_core LIBRARY DESTINATION "lib/${ANDROID_ABI}")
else()
    add_library(tujia_core STATIC ${core_sources})
    option(BIZIC_EXPERIMENT "Build the portable input session and its C API" OFF)
    if(BIZIC_EXPERIMENT)
        target_sources(tujia_core PRIVATE src/session.cpp)
        target_compile_definitions(tujia_core PRIVATE BIZIC_EXPERIMENT=1 BIZIC_SESSION_BRIDGE=1)
        target_include_directories(tujia_core PUBLIC src)
    endif()
endif()
target_include_directories(tujia_core PUBLIC include PRIVATE src)
target_compile_features(tujia_core PUBLIC cxx_std_17)
