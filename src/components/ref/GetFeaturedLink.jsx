// The "Get Featured" button: internal route or external form, per src/config/getFeatured.js.
import { Link } from 'react-router-dom';
import { GET_FEATURED_HREF, GET_FEATURED_EXTERNAL } from '../../config/getFeatured';

export default function GetFeaturedLink({ className = '', children = 'Get Featured', ...rest }) {
  const cls = `inline-flex shrink-0 items-center justify-center whitespace-nowrap bg-brand font-bold text-ink transition-colors hover:bg-[#fb8a3c] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${className}`;
  return GET_FEATURED_EXTERNAL
    ? <a href={GET_FEATURED_HREF} target="_blank" rel="noopener" className={cls} {...rest}>{children}</a>
    : <Link to={GET_FEATURED_HREF} className={cls} {...rest}>{children}</Link>;
}
