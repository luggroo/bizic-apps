#pragma once

#include <chrono>
#include <fstream>
#include <stdexcept>
#include <iostream>
#include <string>
#include <utility>
#include <vector>

using Clock = std::chrono::steady_clock;

inline auto micros(Clock::time_point start) {
    return std::chrono::duration<double, std::micro>(Clock::now() - start).count();
}

// Keys are ASCII. Source spellings and glosses come from TSV columns, so the
// probe can use pairs of tab-delimited fields without escaping punctuation.
struct Replay {
    std::vector<std::pair<std::string, std::string>> menu;
    std::vector<double> latency;
    std::string commit;
    void write(const std::string& schema, const std::string& keys) const {
        std::cout << schema << '\t' << keys << '\t' << commit << '\t';
        for (auto us : latency) std::cout << us << ',';
        for (const auto& [text, note] : menu) std::cout << '\t' << text << '\t' << note;
        std::cout << '\n';
    }
};

inline void peakMemory() {
    // ru_maxrss can include the parent Python process's RSS before exec.
    // Linux VmHWM is the resident peak of this executable's address space.
    std::ifstream status("/proc/self/status");
    for (std::string line; std::getline(status, line);) {
        if (line.compare(0, 6, "VmHWM:") != 0) continue;
        std::cerr << "peak_kib " << std::stol(line.substr(6)) << '\n';
        return;
    }
    throw std::runtime_error("Linux VmHWM unavailable");
}
