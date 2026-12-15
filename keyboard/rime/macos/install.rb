# frozen_string_literal: true
# Use macOS's built-in Ruby and Psych. Parse YAML syntax only, never construct
# application objects or reserialize a user's comments, key order or quoting.
require 'etc'
require 'fileutils'
require 'psych'
require 'tempfile'
require 'tmpdir'

module Bizic
  IDS = %w[bizic bizic_ye bizic_phone bizic_ipa].freeze
  CONFIG = 'default.custom.yaml'
  N = Psych::Nodes
  module_function

  def mapping(node)
    raise 'Expected a YAML mapping' unless node.is_a?(N::Mapping)
    result = {}
    node.children.each_slice(2) do |key, value|
      raise 'Unrecognized or duplicate key' unless key.is_a?(N::Scalar) && !result.key?(key.value)
      result[key.value] = value
    end
    result
  end

  def index(lines, row, col)
    lines.take(row).join.length + col
  end

  # Append to a block or flow collection without moving the existing schemes.
  def append(text, node, items)
    lines = text.lines
    if node.style == N::Mapping::FLOW
      if node.children.empty?
        pos = index(lines, node.end_line, node.end_column - 1)
        addition = items.join(', ')
      else
        last = node.children.last
        pos = index(lines, last.end_line, last.end_column)
        addition = ', ' + items.join(', ')
      end
    else
      pos = index(lines, node.end_line, 0)
      prefix = ' ' * node.start_column
      prefix += '- ' if node.is_a?(N::Sequence)
      newline = text.include?("\r\n") ? "\r\n" : "\n"
      addition = items.map { |item| prefix + item + newline }.join
    end
    text.dup.insert(pos, addition)
  end

  def merge(original)
    raw = original.dup.force_encoding('UTF-8')
    raise 'Expected UTF-8' unless raw.valid_encoding?
    bom = raw.start_with?("\uFEFF") ? "\uFEFF" : ''
    text = raw.delete_prefix(bom)
    text += "\n" unless text.empty? || text.end_with?("\n")
    docs = Psych.parse_stream(text).children
    raise 'Multiple YAML documents' if docs.length > 1
    root = docs.first && docs.first.root
    patch = root && mapping(root)['patch']
    blank = patch.is_a?(N::Scalar) && patch.plain && patch.value.empty?
    keys = patch && !blank ? mapping(patch) : {}
    lists = keys.values_at('schema_list', 'schema_list/+').compact
    present = lists.flat_map do |list|
      raise 'Unsupported schema_list' unless list.is_a?(N::Sequence)
      list.children.map do |item|
        value = mapping(item)['schema']
        raise 'Unsupported schema ID' unless value.is_a?(N::Scalar)
        value.value
      end
    end
    missing = IDS - present
    return original if missing.empty?

    entries = missing.map { |id| "{schema: #{id}}" }
    key = %Q{"schema_list/+": [#{entries.join(', ')}]}
    changed = if lists.any?
                append(text, lists.last, entries)
              elsif blank
                text.dup.insert(index(text.lines, patch.start_line, patch.start_column), " {#{key}}")
              elsif patch
                append(text, patch, [key])
              elsif root
                append(text, root, ["patch: {#{key}}"])
              else
                text + "patch: {#{key}}\n"
              end
    # Verify that the result parses and that the four IDs actually landed in
    # the user's patch. Preserve all original entries, including their order.
    new_patch = mapping(mapping(Psych.parse(changed).root).fetch('patch'))
    after = new_patch.values_at('schema_list', 'schema_list/+').compact.flat_map do |seq|
      seq.children.map { |entry| mapping(entry).fetch('schema').value }
    end
    raise 'Unexpected scheme changes' unless after == present + missing
    (bom + changed).b
  end

  def write(path, data, mode)
    Tempfile.create(['.bizic-', '.tmp'], File.dirname(path)) do |file|
      file.binmode
      file.write(data)
      file.flush
      file.chmod(mode)
      File.rename(file.path, path)
    end
  end

  def install(profile, support, source)
    File.umask(0o077)
    lua = File.join(profile, 'lua')
    [profile, lua, support, File.join(support, 'Backups')].each do |dir|
      raise "Unsafe installation directory: #{dir}" if File.symlink?(dir)
      FileUtils.mkdir_p(dir)
    end
    changes = []
    names = Dir.chdir(source) { Dir['bizic*.schema.yaml', 'lua/bizic*.lua', 'Bizic-*.txt', 'Bizic-README.md'].sort }
    raise 'Incomplete Rime bundle' unless IDS.all? { |id| names.include?("#{id}.schema.yaml") } &&
                                          names.include?('lua/bizic_lookup.lua')
    # Publish the switcher configuration last, after its dependencies.
    (names + [CONFIG]).each do |name|
      root = name.start_with?('Bizic-') ? support : profile
      path = File.join(root, name)
      raise "Unsafe destination: #{name}" if File.symlink?(path) || (File.exist?(path) && !File.file?(path))
      old = File.exist?(path) ? File.binread(path) : nil
      mode = old ? File.stat(path).mode & 0o777 : 0o600
      data = if name == CONFIG && old
               merge(old)
             else
               File.binread(File.join(source, name))
             end
      changes << [name, path, old, data, mode] if old != data
    end
    return if changes.empty?

    backup = nil
    if changes.any? { |entry| entry[2] }
      backup = Dir.mktmpdir(Time.now.strftime('%Y%m%d-%H%M%S-'), File.join(support, 'Backups'))
      changes.each do |name, _, old, _, _|
        next unless old
        path = File.join(backup, name)
        FileUtils.mkdir_p(File.dirname(path))
        File.binwrite(path, old)
      end
    end
    done = []
    begin
      changes.each do |_, path, old, data, mode|
        raise 'File changed during installation' if File.symlink?(path) ||
          (old ? File.binread(path) != old : File.exist?(path))
        write(path, data, mode)
        done << [path, old, mode]
      end
    rescue StandardError
      done.reverse_each { |path, old, mode| old ? write(path, old, mode) : File.unlink(path) }
      raise
    end
    backup
  end
end

if $PROGRAM_NAME == __FILE__
  abort 'Run the user installation as the logged-in user' if Process.uid.zero?
  home = Etc.getpwuid(Process.uid).dir
  Bizic.install(File.join(home, 'Library/Rime'), File.join(home, 'Library/Application Support/Bizic'),
                File.join(__dir__, 'files'))
end
