# Static site - no build step, no backend. Just nginx serving the pages.
FROM nginx:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY index.html sitemap.xml robots.txt /usr/share/nginx/html/
COPY contact-us faqs privacy-policy /usr/share/nginx/html/
COPY assets/ /usr/share/nginx/html/assets/
EXPOSE 80
