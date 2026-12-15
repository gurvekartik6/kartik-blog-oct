import {describe,it,expect} from 'vitest';
import {renderArticle} from '../api/render.js';
describe('server article metadata',()=>{it('escapes content, includes canonical and structured data',()=>{
const shell='<html><head><title>Blog</title><meta name="description" content="blog"></head><body><div id="root"></div></body></html>';
const result=renderArticle(shell,{title:'<script>alert(1)</script>',excerpt:'A & B',content:'<p>Article body</p>'},'test');
expect(result).toContain('https://www.kartik-gurve.blog/blog/test');
expect(result).toContain('BlogPosting');
expect(result).toContain('Article body');
expect(result).not.toContain('<script>alert(1)</script>');
});});
