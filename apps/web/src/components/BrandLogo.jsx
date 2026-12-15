export default function BrandLogo({className='',alt=''}) {
 return <img src={import.meta.env.BASE_URL+'logo-k.webp'} width={96} height={96} alt={alt} className={'site-logo '+className} decoding="async"/>;
}
