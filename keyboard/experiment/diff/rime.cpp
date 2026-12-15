#include "replay.hpp"
#include <rime_api.h>

// Link either the standard Lua plugin or the native module, never both.
int main(int argc, char** argv) {
    const bool continuous = argc == 4 && std::string(argv[3]) == "--continuous";
    const bool all = argc == 4 && std::string(argv[3]) == "--all";
    if (argc != 3 && !continuous && !all) return 2;
    auto start = Clock::now();
    auto api = rime_get_api();
    RIME_STRUCT(RimeTraits, t);
    t.shared_data_dir = argv[1];
    t.user_data_dir = argv[2];
    t.app_name = "rime.bizic";
    t.min_log_level = 2;
    t.log_dir = "";
#ifdef NATIVE
    const char* modules[] = {"default", "bizic", nullptr};
    const std::string prefix = "bizic_native";
#else
    const char* modules[] = {"default", "lua", nullptr};
    const std::string prefix = "bizic";
#endif
    t.modules = modules;
    api->setup(&t);
    api->initialize(&t);
    auto session = api->create_session();
    if (!session) return 3;
    bool cold = true;
    std::string schema, keys, active;
    while (std::cin >> schema >> keys) {
        api->clear_composition(session);
        if (!continuous || schema != active) {
            if (!api->select_schema(session, (prefix + schema.substr(5)).c_str())) return 4;
            active = schema;
        }
        if (cold) std::cerr << "ready_us " << micros(start) << '\n';
        Replay replay;
        auto send = [&](int k) {
            api->process_key(session, k, (k >= 'A' && k <= 'Z') ? 1 : 0);
            RIME_STRUCT(RimeCommit, c);
            if (api->get_commit(session, &c)) {
                replay.commit += c.text;
                api->free_commit(&c);
            }
        };
        for (int k : keys) {
            auto keyStart = Clock::now();
            send(k == '<' ? 0xff08 : k);
            replay.menu.clear();
            RIME_STRUCT(RimeContext, context);
            if (api->get_context(session, &context)) {
                for (int i = 0; i < context.menu.num_candidates && i < 6; ++i) {
                    auto c = context.menu.candidates[i];
                    replay.menu.emplace_back(c.text, c.comment ? c.comment : "");
                }
                api->free_context(&context);
            }
            replay.latency.push_back(micros(keyStart));
            if (cold) {
                std::cerr << "first_us " << micros(start) << '\n';
                cold = false;
            }
        }
        if (all) {
            replay.menu.clear();
            RimeCandidateListIterator it{};
            if (api->candidate_list_begin(session, &it)) {
                while (api->candidate_list_next(&it)) {
                    auto c = it.candidate;
                    replay.menu.emplace_back(c.text, c.comment ? c.comment : "");
                }
                api->candidate_list_end(&it);
            }
        }
        send(' ');
        replay.write(schema, keys);
    }
    peakMemory();
    api->destroy_session(session);
    api->finalize();
}
