import { config as baseConfig } from './wdio.conf.js';

const base = baseConfig.capabilities[ 0 ];
const useLocal = /^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/.test( process.env.MW_SERVER || 'http://localhost' );

export const config = {
	...baseConfig,
	user: process.env.BROWSERSTACK_USERNAME,
	key: process.env.BROWSERSTACK_ACCESS_KEY,
	hostname: 'hub.browserstack.com',
	services: [
		[ 'browserstack', {
			browserstackLocal: useLocal,
			...( useLocal ? { opts: { localIdentifier: 'mediawiki-testing-4' } } : {} ),
			testObservability: true,
			testObservabilityOptions: {
				projectName: 'mediawiki-testing-4',
				buildName: 'mediawiki-testing-4'
			}
		} ]
	],
	maxInstances: 1,
	capabilities: [ {
		'mw:user': base[ 'mw:user' ],
		'mw:pwd': base[ 'mw:pwd' ],
		'mw:screenshotPath': base[ 'mw:screenshotPath' ],
		'mw:width': base[ 'mw:width' ],
		'mw:height': base[ 'mw:height' ],
		browserName: 'chrome',
		'wdio:enforceWebDriverClassic': true,
		'bstack:options': {
			os: 'Windows',
			osVersion: '11',
			browserVersion: 'latest',
			projectName: 'mediawiki-testing-4',
			buildName: 'mediawiki-testing-4',
			local: useLocal,
			...( useLocal ? { localIdentifier: 'mediawiki-testing-4' } : {} )
		}
	} ]
};
