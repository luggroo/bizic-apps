-- Lua and the optional native adapter consume the same ordered prefix menus.
local rules = require("bizic_codes")
local keys, menus = rules.codes, rules.menus
local vowels, longest = {}, 1
for key in pairs(keys) do longest = math.max(longest, #key) end
for v in rules.vowels:gmatch("[^\128-\191][\128-\191]*") do vowels[v] = true end

return function(input, seg)
  local s = input:gsub(":([1-5])", "%1")
  local buf, i = {}, 1
  local menu, base
  while i <= #s do
    -- Consider only token boundaries. For "ng", never reinterpret g as ɡ.
    -- Keep the longest unfinished shortcut, e.g. "ts" in "ats" → atsʰ.
    if not menu and #s-i+1 <= longest then
      menu = menus[s:sub(i)]
      if menu then base = table.concat(buf) end
    end
    local c = s:sub(i,i)
    if c == "~" then
      for j = #buf, 1, -1 do
        if vowels[buf[j]] then buf[j] = buf[j].."̃"; break end
      end
      i = i+1
    elseif c == "|" then
      i = i+1
    else
      local key = c
      for n = math.min(longest, #s-i+1), 2, -1 do
        local part = s:sub(i,i+n-1)
        if keys[part] then key = part; break end
      end
      buf[#buf+1] = keys[key] or c
      i = i+#key
    end
  end

  local exact = table.concat(buf)
  local function emit(text, hint)
    if text == "" then return end
    local comment = hint and hint ~= "" and " "..hint or ""
    yield(Candidate("ipa", seg.start, seg._end, text, comment))
  end
  local first = menu and menu[1]
  emit(exact, first and base..first[1] == exact and first[2])
  for _,row in ipairs(menu or {}) do
    local text = base..row[1]
    if text ~= exact then emit(text, row[2]) end
  end
end
