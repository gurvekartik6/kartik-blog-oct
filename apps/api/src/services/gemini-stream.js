export async function streamGemini(body,onDelta,closed=()=>false){
  const reader=body.getReader(),decoder=new TextDecoder();let buffer='',text='',usage;
  const consume=line=>{if(!line.startsWith('data:'))return;const payload=line.slice(5).trim();if(!payload||payload==='[DONE]')return;const event=JSON.parse(payload);if(event.error)throw new Error('Gemini streaming error');usage=event.usageMetadata||usage;for(const part of event.candidates?.[0]?.content?.parts||[]){if(!part.thought&&typeof part.text==='string'){text+=part.text;onDelta(part.text);}}};
  try{for(;;){if(closed())throw new Error('Client disconnected');const {value,done}=await reader.read();buffer+=decoder.decode(value||new Uint8Array(),{stream:!done});const lines=buffer.split('\n');buffer=lines.pop();for(const line of lines)consume(line);if(done)break;}if(buffer)consume(buffer);return {text,usage};}finally{await reader.cancel().catch(()=>{});reader.releaseLock();}
}
