import {Component} from 'react';
import {Link} from 'react-router-dom';
export default class ErrorBoundary extends Component{
 state={failed:false};
 static getDerivedStateFromError(){return {failed:true}}
 componentDidUpdate(previous){if(this.state.failed&&previous.resetKey!==this.props.resetKey)this.setState({failed:false})}
 render(){return this.state.failed?<main className="container page-main"><section className="publication-state" role="alert"><h1>Something went wrong.</h1><p>Your browser could not display this page. Try reloading it.</p><div className="workspace-actions"><button className="button button-dark" onClick={()=>window.location.reload()}>Reload page</button><Link className="button button-quiet" to="/">Return home</Link></div></section></main>:this.props.children}
}
