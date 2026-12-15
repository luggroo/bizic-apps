-- Offline lookup. Each shard is an immutable string, loaded on demand.
local rules = require("bizic_endings")
local endings = rules.rows
local ov = require("bizic_ov")
local M = {}
local function lookup(key, col, partial)
  local result = {}
  if not key:match("^[a-z]+$") or key:len()>128 then return result end
  local module = "bizic_idx_"..key:sub(1,1)
  local ok, data = pcall(require,module)
  if not ok then return result end
  local _,p = data:find("\n"..key.."\t",1,true)
  if not p then return result end
  local row = data:sub(p+1,data:find("\n",p+1,true)-1)
  local exact,more = row:match("^([^#]*)#(.*)$")
  local function add(s,mark)
    for ye,accent,ipa,gloss,v,ids in s:gmatch("([^|\t]+)|([^|]+)|([^|]*)|([^|]*)|([vn])|([^|\t]*)") do
      local text = ({ye,accent,ipa})[col]
      if text~="" then
        local object,verb=ids:match("(%S+) (%S+)$")
        result[#result+1]={text=text,g=mark..gloss,ye=ye,ids=ids,object_id=object,verb_id=verb,
                          verb=v=="v" or (verb and ov.hosts[verb])}
      end
    end
  end
  add(exact,"")
  if partial then add(more,"↗ ") end
  return result
end
local function suffixes(host,prefix,col,emit,chain)
  for _,e in ipairs(endings) do
    local b,f=e[1],e[col+2]
    local link=chain and rules.special[chain.."-"..b]
    local matches=b:sub(1,#prefix)==prefix or e[3]:sub(1,#prefix)==prefix
    if not matches and rules.prefixes[b] then
      for _,p in ipairs(rules.prefixes[b]) do
        if p:sub(1,#prefix)==prefix then matches=true;break end
      end
    end
    if (not chain or rules.nominal[b] or link) and f~="" and matches then
      local sep=link and link[2] or rules.separators[b] or "-"
      if col==3 and sep~=" " then sep=rules.ipa_separator end
      emit(host..sep..f,link and link[1] or e[2])
    end
  end
end
function M.init(env)
  local id=env.engine.schema.schema_id
  env.col=id=="bizic_ye" and 1 or id=="bizic_phone" and 3 or 2
end
function M.func(input,seg,env)
  local col=env.col
  local seen={}
  local function emit(text,note,sense)
    local identity=sense and text.."\t"..sense or text
    if seen[identity] then return end
    seen[identity]=true
    yield(Candidate("bizic",seg.start,seg._end,text," "..note))
  end
  local key=input:gsub("zz","-")
  local stem,prefix=key:match("^([a-z]*)%-(.*)$")
  if stem then
    if stem=="" then suffixes("",prefix,col,emit);return end
    local chain,rest=prefix:match("^([a-z]+)%-(.*)$")
    for _,word in ipairs(lookup(stem,col,false)) do
      if word.verb then
        local function ending(form,gloss)
          if word.ids~="" then emit(form,word.g.." · "..gloss,word.g)
          else emit(form,gloss) end
        end
        if chain then
          for _,e in ipairs(endings) do
            local b=e[1]
            if (chain==b or chain==e[3]) and not rules.nominal[b] and not rules.terminal[b] and e[col+2]~="" then
              suffixes(word.text..(col==3 and rules.ipa_separator or "-")..e[col+2],rest,col,ending,b)
            end
          end
        else suffixes(word.text,prefix,col,ending) end
        if not ov.codes[stem] then return end
      end
    end
    return
  end
  local hits=lookup(key,col,true)
  if ov.codes[key] then
    for _,r in ipairs(hits) do emit(r.text,r.g,r.ids~="" and r.g) end
    return
  end
  -- Predict a full suffix on a bare verb. An exact tone-coded word wins.
  if not hits[1] or hits[1].ye:gsub("[ %-]","")~=key then
    local tried={}
    for _,e in ipairs(endings) do
      local b=e[1]
      if not tried[b] and #key>=#b+2 and key:sub(-#b)==b then
        tried[b]=true
        local stem_key=key:sub(1,#key-#b)
        local matched=false
        for i,base in ipairs(lookup(stem_key,col,false)) do
          if i>1 and not ov.codes[stem_key] then break end
          if base.verb then
            suffixes(base.text,b,col,function(form,gloss)
              emit(form,base.g.." · "..gloss,base.ids~="" and base.g)
              matched=true
            end)
          end
        end
        if matched then break end
      end
    end
  end
  -- Give the highest-ranked gloss priority for a compact candidate strip.
  for _,r in ipairs(hits) do emit(r.text,r.g) end
  if hits[1] and hits[1].verb and hits[1].ye==key then
    suffixes(hits[1].text,"",col,emit)
  end
end
return M
