const puppeteer = require('puppeteer');

(async () => {
    let hasError = false;
    const browser = await puppeteer.launch();
    const page = await browser.newPage();
    
    page.on('console', msg => {
        if (msg.type() === 'error' && !msg.text().includes('favicon')) {
            hasError = true;
            console.error('PAGE ERROR:', msg.text());
        } else {
            console.log('PAGE LOG:', msg.text());
        }
    });

    page.on('pageerror', error => {
        hasError = true;
        console.error('PAGE EXCEPTION:', error.message);
    });

    page.on('request', request => {
        if (request.resourceType() === 'fetch' || request.resourceType() === 'xhr' || request.resourceType() === 'script') {
            console.log('REQ:', request.url());
        }
    });

    page.on('response', response => {
        if (!response.ok()) {
            console.error('FAILED RESP:', response.url(), response.status());
        }
    });

    try {
        await page.goto('http://localhost:3000', { waitUntil: 'networkidle0' });
    } catch (e) {
        console.error("Failed to load page: ", e);
    }
    
    await browser.close();
    
    // exit with code so we know
    if (hasError) process.exit(1);
})();