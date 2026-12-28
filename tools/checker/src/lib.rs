use wasm_bindgen::prelude::*;use nlprule::{Rules,Tokenizer};use std::io::Read;
fn gz(b:&[u8])->Vec<u8>{let mut v=Vec::new();flate2::read::GzDecoder::new(b).read_to_end(&mut v).unwrap();v}
#[wasm_bindgen] pub struct Checker{t:Tokenizer,r:Rules}
#[wasm_bindgen] impl Checker{
 #[wasm_bindgen(constructor)] pub fn new()->Checker{let t=gz(include_bytes!("nlp_de_tokenizer.bin.gz"));let r=gz(include_bytes!("nlp_de_rules.bin.gz"));Checker{t:Tokenizer::from_reader(&mut t.as_slice()).unwrap(),r:Rules::from_reader(&mut r.as_slice()).unwrap()}}
 pub fn check(&self,s:&str)->String{let v:Vec<_>=self.r.suggest(s,&self.t).iter().map(|x|serde_json::json!({"from":x.span().char().start,"to":x.span().char().end,"msg":x.message(),"rep":x.replacements(),"src":x.source()})).collect();serde_json::to_string(&v).unwrap()}
 pub fn tags(&self,s:&str)->String{let mut v=Vec::new();for q in self.t.pipe(s){let mut o=Vec::new();for t in q.tokens(){let mut g:Vec<(String,String)>=t.word().tags().iter().map(|d|(d.lemma().as_str().to_string(),d.pos().as_str().to_string())).collect();g.sort();g.dedup();let sp=t.span().char();o.push(serde_json::json!([t.word().as_str(),sp.start,sp.end,g]));}v.push(o);}serde_json::to_string(&v).unwrap()}
 pub fn known(&self,w:&str)->String{let mut g:Vec<String>=self.t.tagger().get_tags(w).map(|d|d.pos().as_str().to_string()).filter(|p|!p.is_empty()&&p!="UNKNOWN").collect();g.sort();g.dedup();g.join(" ")}
}
