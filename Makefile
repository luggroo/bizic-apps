.PHONY: data lexicon web offline wasm android test check-sync language-rules test-session default-ipa
data:
	python3 scripts/build-platform-site.py --data-only

lexicon: data
	python3 keyboard/tools/build_platform_lexicon.py build/data keyboard/shared/bundle/Assets/northern-words.tsv

web:
	python3 scripts/build-platform-site.py

offline:
	pnpm --dir scripts/mobile-compat --ignore-workspace install --frozen-lockfile --ignore-scripts
	python3 scripts/export-offline.py keyboard/build/platform-reader/learning.zip --android --pin keyboard/build/platform-reader/learning.sha256

wasm:
	scripts/build-platform-wasm.sh

android:
	cd keyboard && ./gradlew :app:assembleTypingOnlyDebug :app:assembleHandwritingDebug

test: data fetch-research
	keyboard/tools/test-core.sh
	python3 -m unittest discover -s keyboard/qa -p 'test_*.py'
	node scripts/test-spelling-converter.cjs
	node scripts/test-lexical-reviews.cjs
	node scripts/test-lexical-form-keys.cjs
	python3 scripts/test-lexical-form-keys.py
	node scripts/test-lexical-form-reviews.cjs
	node scripts/test-baojing-examples.cjs

language-rules:
	python3 -B keyboard/tools/generate_language_rules.py
	python3 -B keyboard/tools/generate_session_index.py

test-session:
	bash keyboard/tools/test-session.sh
	python3 -B keyboard/tools/test_language_rules.py

default-ipa:
	python3 scripts/build-default-ipa.py --write
	$(MAKE) data offline
	python3 scripts/check-keyboard-sync.py --site build/data --reader keyboard/build/platform-reader --write
	python3 -X utf8 keyboard/rime/package.py build/rime

check-sync: data offline
	python3 scripts/build-default-ipa.py
	python3 scripts/test-default-ipa.py
	python3 -X utf8 keyboard/rime/package.py build/rime
	python3 -B keyboard/tools/generate_session_index.py --check
	python3 scripts/check-keyboard-sync.py --site build/data --reader keyboard/build/platform-reader
	python3 keyboard/tools/build_platform_lexicon.py build/data build/northern-words.tsv
	cmp build/northern-words.tsv keyboard/shared/bundle/Assets/northern-words.tsv
	python3 keyboard/tools/import_syllable_bigrams.py build/data --output build/syllable_bigrams.tsv
	cmp build/syllable_bigrams.tsv keyboard/shared/bundle/Assets/syllable_bigrams.tsv


.PHONY: fetch-data preview
fetch-data:
	python3 tools/dictionary.py

data web offline wasm android language-rules test-session default-ipa: | fetch-data

preview: web
	python3 tools/preview.py build/web --copy

.PHONY: fetch-research
fetch-research: fetch-data
	python3 tools/dictionary.py --research
