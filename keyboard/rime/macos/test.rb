# frozen_string_literal: true
require_relative 'install'

def check(ok)
  raise "Failed: #{caller.first}" unless ok
end

samples = [
  '', "# 只保留注释\n", "patch: # example\n", "patch: {}",
  "customization:\n  generator: Rime\n",
  "patch:\n  menu/page_size: 7 # 保留\n",
  "patch:\n  schema_list:\n    - schema: luna_pinyin\n  menu/page_size: 7\n",
  "patch:\n  schema_list:\n  - {schema: luna_pinyin}\n  - {schema: bizic}\n",
  "patch: {schema_list: [{schema: luna_pinyin}, {schema: bizic_phone}], k: '保留'}",
  "patch: {schema_list: [], 'schema_list/+': [{schema: bizic}]}",
  "patch:\n  \"schema_list/+\":\n    - schema: luna_pinyin\n  style: 元书\n",
  "\uFEFFpatch:\r\n  schema_list: [{schema: luna_pinyin}] # 中文\r\n"
]
samples.each do |sample|
  result = Bizic.merge(sample.b)
  check(Bizic.merge(result) == result)
  check(!sample.include?('#') || result.include?(sample.split('#').last.lines.first.strip.b))
  check(!sample.include?("luna_pinyin") || result.include?("luna_pinyin"))
  check(!sample.include?('menu/page_size: 7') || result.include?('menu/page_size: 7'))
  Bizic::IDS.each { |id| check(result.scan(/schema: #{id}\b/).length == 1) }
end

files = File.expand_path(ARGV.fetch(0))
Dir.mktmpdir('bizic-test-') do |tmp|
  dest = File.join(tmp, '用户 Rime')
  support = File.join(tmp, 'Application Support', 'Bizic')
  config = File.join(dest, Bizic::CONFIG)
  run = lambda { Bizic.install(dest, support, files) }
  run.call
  check(File.binread(config) == File.binread(File.join(files, Bizic::CONFIG)))
  check(run.call.nil?)
  check(Dir.children(File.join(support, 'Backups')).empty?)
  Dir.chdir(files) do
    Dir['lua/*.lua', '*.schema.yaml'].each { |name| check(FileUtils.compare_file(name, File.join(dest, name))) }
  end

  original = samples[6].b
  File.binwrite(config, original)
  user_data = File.join(dest, 'lua', 'custom.lua')
  File.binwrite(user_data, 'keep me')
  schema = File.join(dest, 'bizic.schema.yaml')
  File.binwrite(schema, 'old version')
  backup = run.call
  check(File.binread(File.join(backup, Bizic::CONFIG)) == original)
  check(File.binread(File.join(backup, 'bizic.schema.yaml')) == 'old version')
  check(File.binread(user_data) == 'keep me')
  check(File.binread(config) == Bizic.merge(original))
  check(run.call.nil?)

  ['patch: [broken', 'patch: {schema_list: not_a_list}', "patch: {}\npatch: {}\n"].each do |invalid|
    File.binwrite(config, invalid)
    File.binwrite(schema, 'must not be overwritten')
    failed = begin
      run.call
      false
    rescue Psych::SyntaxError, RuntimeError
      true
    end
    check(failed && File.binread(config) == invalid && File.binread(schema) == 'must not be overwritten')
  end
  File.unlink(config)
  File.symlink(user_data, config)
  failed = begin
    run.call
    false
  rescue RuntimeError
    true
  end
  check(failed && File.binread(user_data) == 'keep me')
end
puts "#{samples.size} YAML cases and fresh install, repeat install, upgrade, backup and refusal checks passed"
