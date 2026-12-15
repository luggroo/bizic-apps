// Exercise the real composition and commit notifications, not a mock engine.
#include "candidate.hpp"
#include <rime/context.h>
#include <rime/key_event.h>
#include <rime/service.h>
#include <cassert>
#include <iostream>

namespace {
RimeApi* api = rime_get_api();

void type(RimeSessionId s, const std::string& keys) {
    for (char ch : keys)
        assert(api->process_key(s, ch, ch >= 'A' && ch <= 'Z' ? kShiftMask : 0));
}

rime::an<bizic::Candidate> selected(RimeSessionId s) {
    auto session = rime::Service::instance().GetSession(s);
    auto item = rime::As<bizic::Candidate>(session->context()->GetSelectedCandidate());
    assert(item);
    return item;
}

std::string committed(RimeSessionId s) {
    RIME_STRUCT(RimeCommit, commit);
    assert(api->get_commit(s, &commit));
    std::string text = commit.text;
    api->free_commit(&commit);
    return text;
}

void interactions(RimeSessionId s) {
    auto other = api->create_session();
    assert(api->select_schema(other, "bizic_native"));

    type(s, "mairou");
    auto first = selected(s);
    assert(first->choice.lexemeIds == "w2059 w1754");
    assert(first->choice.composed && first->choice.history.empty());
    assert(first->comment() == " 买肉‹组›");
    assert(first->start() == 0 && first->end() == 6 && first->choice.consumed == 6);
    assert(api->highlight_candidate(s, 1));
    auto second = selected(s);
    assert(second->choice.lexemeIds == "w2059 w1411");
    assert(second->comment() == " 卖肉‹组›");
    assert(api->select_candidate(s, 1));
    assert(committed(s) == "sǐ lǔ");

    type(s, "chidongxi");
    assert(selected(s)->choice.history == second->choice.lexemeIds);
    assert(selected(s)->choice.lexemeIds == "han-tujia-85-f8914bb80cee28");
    assert(selected(s)->comment() == " 吃东西");
    api->clear_composition(s);
    type(s, "ngaf");
    assert(selected(s)->choice.history == second->choice.lexemeIds); // cancel
    type(other, "ngaf");
    assert(selected(other)->choice.history.empty()); // isolated session
    api->clear_composition(other);

    // The spelling gá is shared by w684 and w685. Learn the item actually
    // chosen, including when the second sense is on a later page.
    type(other, "gaf");
    assert(selected(other)->choice.lexemeIds == "w684");
    auto* ctx = rime::Service::instance().GetSession(other)->context();
    const auto& segment = ctx->composition().back();
    size_t index = 0;
    for (;; ++index) {
        auto item = rime::As<bizic::Candidate>(segment.GetCandidateAt(index));
        assert(item);
        if (item->choice.lexemeIds == "w685" && item->choice.chain.empty()) {
            assert(item->text() == selected(other)->text());
            break;
        }
    }
    assert(api->select_candidate(other, index));
    assert(committed(other) == "gá");
    type(other, "ngaf");
    assert(selected(other)->choice.history == "w685");
    api->destroy_session(other);
    api->clear_composition(s);

    // An editor navigation key outside a composition invalidates history.
    api->process_key(s, XK_Left, 0);
    type(s, "gaf-bo-la");
    auto chain = selected(s);
    assert(chain->choice.history.empty());
    assert(chain->choice.lexemeIds == "w684" && !chain->choice.chain.empty());
    type(s, " ");
    assert(committed(s) == "gá-bola");

    // Pick two segments, using an actual caret position from the C API.
    type(s, "ngafgaf");
    api->set_caret_pos(s, 4);
    assert(selected(s)->end() == 4);
    assert(api->select_candidate(s, 0));
    auto tail = selected(s);
    assert(tail->start() == 4 && tail->end() == 7);
    assert(tail->choice.start == 0 && tail->choice.end == 3);
    assert(api->select_candidate(s, 0));
    assert(committed(s) == "ngágá");
    type(s, "mairou");
    assert(selected(s)->choice.history == "w684 w1585 w684");
    assert(selected(s)->choice.lexemeIds == second->choice.lexemeIds);
    assert(selected(s)->choice.rankReason == "learned");
    api->clear_composition(s);
    api->set_option(s, "incognito", true);
    type(s, "mairou");
    assert(selected(s)->choice.lexemeIds == first->choice.lexemeIds);
    type(s, " ");
    assert(committed(s) == "sǐ pū");
    api->set_option(s, "incognito", false);
    type(s, "mairou");
    assert(selected(s)->choice.history.empty());
    assert(selected(s)->choice.lexemeIds == second->choice.lexemeIds);
    api->clear_composition(s);

    assert(api->select_schema(s, "bizic_native_ye"));
    type(s, "chirou");
    assert(selected(s)->choice.history.empty());
    type(s, " ");
    assert(committed(s) == "sir gaf");
    assert(api->select_schema(s, "bizic_native_phone"));
    type(s, "ngaf ");
    assert(committed(s) == "ŋa³⁵");
    assert(api->select_schema(s, "bizic_native_ipa"));
    type(s, "nga24");
    assert(api->process_key(s, XK_BackSpace, 0));
    type(s, " ");
    assert(committed(s) == "ŋa²");

    // Schema-local phrases from the test patch.
    assert(api->select_schema(s, "bizic_native"));
    type(s, "qwerty ");
    assert(committed(s) == "ngá gá");
}
} // namespace

int main(int argc, char** argv) {
    if (argc != 3 && argc != 4) return 2;
    RIME_STRUCT(RimeTraits, traits);
    traits.shared_data_dir = argv[1];
    traits.user_data_dir = argv[2];
    traits.app_name = "rime.bizic";
    traits.log_dir = "";
    traits.min_log_level = 2;
    RIME_MODULE_LIST(modules, "default", "bizic");
    traits.modules = modules;
    api->setup(&traits);
    api->initialize(&traits);
    auto s = api->create_session();
    assert(api->select_schema(s, "bizic_native"));
    if (argc == 3) {
        interactions(s);
    } else {
        type(s, "ngaf ");
        assert(committed(s) == "ngaf"); // missing data: editor preserves input
    }
    api->destroy_session(s);
    api->finalize();
    std::cout << (argc == 3 ? "Native metadata and input checks passed\n"
                            : "Missing dictionary fallback passed\n");
}
