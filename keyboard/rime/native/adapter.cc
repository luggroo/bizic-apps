#include "candidate.hpp"
#ifdef BIZIC_PACKED
#include "mapped_index.hpp"
#endif
#include <rime/context.h>
#include <rime/engine.h>
#include <rime/key_event.h>
#include <rime/schema.h>
#include <rime/service.h>
#include <rime/translation.h>
#include <rime/translator.h>
#include <algorithm>
#include <fstream>
#include <iostream>
#include <mutex>
#include <stdexcept>

namespace bizic {
namespace {

#ifndef BIZIC_PACKED
std::string read(const rime::path& path) {
    std::ifstream file(path, std::ios::binary);
    if (!file || file.peek() == std::ifstream::traits_type::eof())
        throw std::runtime_error("missing or empty " + path.filename().string());
    return {std::istreambuf_iterator<char>(file), {}};
}

#endif

class Translator final : public rime::Translator {
public:
    Translator(const rime::Ticket& ticket, std::shared_ptr<const tujia::Lexicon> words)
        : rime::Translator(ticket), words_(std::move(words)), session_(*words_) {
        const auto& id = engine_->schema()->schema_id();
        if (id == "bizic_native_ye") request_.output = tujia::Output::Ye;
        if (id == "bizic_native_phone") request_.output = tujia::Output::Ipa;
        if (id == "bizic_native_ipa") request_.output = tujia::Output::DirectIpa;

        auto* config = engine_->schema()->config();
        int flags = 0;
        if (config->GetInt("bizic/chinese_input", &flags) && flags >= 0)
            request_.chineseInput = static_cast<uint32_t>(flags);
        config->GetBool("bizic/learn", &learn_);
        if (auto phrases = config->GetMap("bizic/phrases")) {
            for (const auto& pair : *phrases)
                if (auto text = rime::As<rime::ConfigValue>(pair.second))
                    session_.addPhrase(pair.first, text->str());
        }

        auto* ctx = engine_->context();
        commit_ = ctx->commit_notifier().connect([this](rime::Context* context) {
            if (context->get_option("dumb") || context->get_option("incognito")) {
                session_.reset();
                return;
            }
            // Selections can be reopened before commit. Learn only committed
            // items, preserving the order of a multi-segment composition.
            for (const auto& seg : context->composition()) {
                if (seg.end == seg.start) continue;
                auto original = rime::Candidate::GetGenuineCandidate(seg.GetSelectedCandidate());
                if (auto item = rime::As<Candidate>(original))
                    session_.commit(item->choice, learn_);
                else
                    session_.reset();
            }
        });
        unhandled_ = ctx->unhandled_key_notifier().connect(
            [this](rime::Context*, const rime::KeyEvent& key) {
                // Outside the composition Rime cannot see the host document.
                if (!key.release() && (key.keycode() < XK_Shift_L || key.keycode() > XK_Hyper_R))
                    session_.reset();
            });
    }

    rime::an<rime::Translation> Query(const std::string& input, const rime::Segment& seg) override {
        // The schema only accepts ASCII keystrokes. Offsets in that range
        // have the same values in Rime's UTF-8 and the core's UTF-16.
        if (!seg.HasTag("abc") || input.empty() ||
            std::any_of(input.begin(), input.end(), [](unsigned char c) { return c >= 128; }))
            return nullptr;
        request_.input = input;
        request_.learn = learn_ && !engine_->context()->get_option("incognito");
        auto result = rime::New<rime::FifoTranslation>();
        for (auto& value : session_.query(request_)) {
            if (value.start != 0 || value.end <= 0 || size_t(value.end) > input.size()) continue;
            result->Append(rime::New<Candidate>(seg.start, std::move(value)));
        }
        return result;
    }

private:
    std::shared_ptr<const tujia::Lexicon> words_;
    tujia::Session session_;
    tujia::Request request_;
    bool learn_ = false;
    boost::signals2::scoped_connection commit_, unhandled_;
};

// The engine expects a valid component even on missing data. Let the
// standard editor handle raw input if the native index could not load.
class Unavailable final : public rime::Translator {
public:
    using rime::Translator::Translator;
    rime::an<rime::Translation> Query(const std::string&, const rime::Segment&) override {
        return nullptr;
    }
};

// One immutable index per registry lifetime. A new session per translator
// avoids sharing history, frequencies or user phrases across input contexts.
class Factory final : public rime::Translator::Component {
public:
    rime::Translator* Create(const rime::Ticket& ticket) override {
        try {
            std::call_once(init_, [this] {
                auto dir = rime::Service::instance().deployer().user_data_dir / "bizic-assets";
#ifdef BIZIC_PACKED
                words_ = std::make_shared<tujia::Lexicon>(tujia::mapIndex((dir / "bizic.idx").c_str()));
#else
                words_ = std::make_shared<tujia::Lexicon>(
                    read(dir / "words.tsv") + read(dir / "northern-words.tsv"),
                    read(dir / "ngrams.tsv"), read(dir / "syllable_bigrams.tsv"),
                    read(dir / "syllable_senses.tsv"), "", read(dir / "gloss-pinyin.tsv"));
#endif
            });
            return new Translator(ticket, words_);
        } catch (const std::exception& e) {
            std::cerr << "bizic_translator: " << e.what() << '\n';
            return new Unavailable(ticket);
        }
    }

private:
    std::once_flag init_;
    std::shared_ptr<const tujia::Lexicon> words_;
};

} // namespace
} // namespace bizic

static void rime_bizic_initialize() {
    rime::Registry::instance().Register("bizic_translator", new bizic::Factory);
}

static void rime_bizic_finalize() {
    rime::Registry::instance().Unregister("bizic_translator");
}

RIME_REGISTER_MODULE(bizic)
