from pathlib import Path
p=Path('keyboard/app/src/main/java/biz/tujia/ime/TujiaIme.java')
s=p.read_text()
for anchor,data in [
 ('super.onStartInput(editor, restarting);','"Start " + restarting + " active=" + inputViewActive + " id=" + editor.fieldId + " mode=" + mode'),
 ('super.onStartInputView(editor, restarting);','"View " + restarting + " id=" +editor.fieldId'),
 ('private void layoutKeyboard() {','"Layout"'),
 ('private boolean commitPunctuation(String text) {','"Punctuation"'),
 ('private void typeChar(char c) {','"Character"'),
 ('private void buildKeys() {','"Keys"'),
 ('private void resetDraft() {','"Reset"')]:
 s=s.replace(anchor,anchor+'\n        android.util.Log.i("GestureQA", '+data+');')
p.write_text(s)
p=p.with_name("KeyboardTap.java")
s=p.read_text().replace('switch (event.getActionMasked()) {','''android.util.Log.i("GestureQA","Touch "+event.getActionMasked()+" view="+System.identityHashCode(key));
        switch (event.getActionMasked()) {''')
p.write_text(s)
