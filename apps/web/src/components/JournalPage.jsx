import {Link} from 'react-router-dom';
import {ArrowLeft,ArrowRight,ArrowUpRight,RefreshCw} from 'lucide-react';

export function JournalBreadcrumb({label}){
 return <nav className="journal-breadcrumb" aria-label="Breadcrumb"><Link to="/"><ArrowLeft size={15}/> Home</Link><span aria-hidden="true">/</span><span aria-current="page">{label}</span></nav>;
}
export function JournalPageState({error,retry}){
 return <main className="container journal-page"><section className="publication-state" role={error?'alert':'status'}>{error?<><h1>Unable to load this page.</h1><p>{error}</p><button className="button button-quiet" onClick={retry}><RefreshCw size={16}/> Try again</button></>:<><span className="publication-spinner"/><p>Loading page…</p></>}</section></main>;
}
export function JournalClosing({eyebrow,title,description,primary,secondary}){
 return <section className="journal-closing"><div><span className="journal-overline">{eyebrow}</span><h2>{title}</h2><p>{description}</p></div><div className="journal-closing-actions"><Link className="button button-dark" to={primary.to}>{primary.label}<ArrowRight size={17}/></Link>{secondary&&<Link className="button button-quiet" to={secondary.to}>{secondary.label}<ArrowUpRight size={17}/></Link>}</div></section>;
}
