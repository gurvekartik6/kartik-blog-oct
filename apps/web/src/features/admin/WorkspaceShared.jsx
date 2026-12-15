import useQuery from '../../hooks/useQuery.js';
export const useLoad=useQuery;
export function Head({title,description,children}){return <div className="admin-page-title"><div><h1>{title}</h1><p>{description}</p></div>{children}</div>}
export function ErrorLine({error}){return error?<p role="alert" className="admin-inline-error">{error}</p>:null}
