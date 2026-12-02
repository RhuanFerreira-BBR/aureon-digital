<?xml version="1.0" encoding="UTF-8"?>
<xsl:stylesheet version="1.0"
  xmlns:xsl="http://www.w3.org/1999/XSL/Transform"
  xmlns:sm="http://www.sitemaps.org/schemas/sitemap/0.9"
  xmlns:xhtml="http://www.w3.org/1999/xhtml">
  <xsl:output method="html" encoding="UTF-8" indent="yes" />
  <xsl:template match="/">
    <html lang="pt-BR">
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>Sitemap | AUREON</title>
        <style>
          :root { color-scheme: light; font-family: Arial, sans-serif; color: #202124; background: #f5f6f7; }
          * { box-sizing: border-box; }
          body { margin: 0; padding: 40px 20px; }
          main { max-width: 1100px; margin: 0 auto; }
          h1 { margin: 0 0 8px; font-size: clamp(28px, 5vw, 40px); }
          p { margin: 0 0 24px; color: #5f6368; }
          .table-wrap { overflow-x: auto; background: #fff; border: 1px solid #dadce0; border-radius: 8px; }
          table { width: 100%; border-collapse: collapse; text-align: left; }
          th, td { padding: 14px 16px; border-bottom: 1px solid #e8eaed; vertical-align: top; }
          th { background: #f8f9fa; font-size: 13px; white-space: nowrap; }
          tr:last-child td { border-bottom: 0; }
          td { font-size: 14px; line-height: 1.5; }
          a { color: #1769aa; overflow-wrap: anywhere; }
          .languages { display: flex; flex-wrap: wrap; gap: 8px; }
          .languages a { white-space: nowrap; }
          @media (max-width: 640px) {
            body { padding: 24px 12px; }
            th, td { padding: 11px 12px; }
          }
        </style>
      </head>
      <body>
        <main>
          <h1>Sitemap da AUREON</h1>
          <p><xsl:value-of select="count(sm:urlset/sm:url)" /> URLs indexáveis, com datas de atualização e versões por idioma.</p>
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>URL</th>
                  <th>Última atualização</th>
                  <th>Idiomas</th>
                </tr>
              </thead>
              <tbody>
                <xsl:for-each select="sm:urlset/sm:url">
                  <tr>
                    <td><a href="{sm:loc}"><xsl:value-of select="sm:loc" /></a></td>
                    <td><xsl:value-of select="sm:lastmod" /></td>
                    <td>
                      <div class="languages">
                        <xsl:for-each select="xhtml:link">
                          <a href="{@href}"><xsl:value-of select="@hreflang" /></a>
                        </xsl:for-each>
                      </div>
                    </td>
                  </tr>
                </xsl:for-each>
              </tbody>
            </table>
          </div>
        </main>
      </body>
    </html>
  </xsl:template>
</xsl:stylesheet>
