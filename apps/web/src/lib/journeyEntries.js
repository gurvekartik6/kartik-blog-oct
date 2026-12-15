// The CMS remains the source of truth. Dates are displayed only when present in its text.
export function journeyEntries(entries){
 if(!Array.isArray(entries))return [];
 return entries.filter(entry=>entry&&typeof entry==='object').map((entry,index)=>{
  const title=typeof entry.title==='string'&&entry.title.trim()?entry.title.trim():'Experience';
  const raw=typeof entry.description==='string'?entry.description.trim():'';
  const match=raw.match(/^((?:(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+)?\d{4}\s*[-–—]\s*(?:(?:(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+)?\d{4}|Present))\.\s*/i);
  const date=typeof entry.date==='string'&&entry.date.trim()?entry.date.trim():match?.[1]||'';
  const description=match?raw.slice(match[0].length):raw;
  const category=/\b(intern|internship)\b/i.test(title)?'internship':/\b(diploma|b\.?tech|degree|education)\b/i.test(title)?'education':/\b(president|head|lead|leadership)\b/i.test(title)?'leadership':/\b(instructor|teacher|teaching)\b/i.test(title)?'teaching':'experience';
  return {id:'milestone-'+(index+1),number:String(entry.number||index+1).padStart(2,'0'),title,description,date,category};
 });
}
