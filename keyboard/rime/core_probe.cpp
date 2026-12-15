#include "lexicon.hpp"
#include <fstream>
#include <iostream>
#include <iterator>
using namespace tujia;
static std::string read(const char* p){std::ifstream f(p);return std::string(std::istreambuf_iterator<char>(f),{});}
int main(int argc,char** argv){
  if (argc != 3) return 2;
  Lexicon dict(read(argv[1]),{},{},{},{},read(argv[2]));
  std::string k;
  while(std::cin>>k){
    auto v=dict.reverseChinese(k,Mode::Pinyin,Orthography::Diacritic,"",false);
    std::cout<<k;
    for(auto& c:v) std::cout<<"\t"<<c.text<<"|"<<c.shortMeaning<<"|"<<c.lexemeIds;
    std::cout<<std::endl;
  }
}
