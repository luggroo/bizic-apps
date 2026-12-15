"""Public APK filenames shared by release mirrors."""


def apk_names(version):
    names = {}
    for edition, offline_title, online_title in [
        ('keyboard', '土家语输入法（离线无词典）', '土家语输入法（无词典）'),
        ('academy', '毕兹词谱及输入法（离线）', '毕兹词谱及输入法'),
    ]:
        for kind, input_name in [('typing', '打字'), ('handwriting', '打字加手写')]:
            base = f'bizic-cipu-{version}-{edition}-{kind}'
            names[base + '.apk'] = f'{offline_title}-{version}-{input_name}.apk'
            names[base + '-online.apk'] = f'{online_title}-{version}-{input_name}.apk'
    return names
