import { config as wdioDefaults } from 'wdio-mediawiki/wdio-defaults.conf.js';

export const config = { ...wdioDefaults,
	specs: [ 'tests/specs/**/*.js' ],
	specFileRetries: 0,
	capabilities: wdioDefaults.capabilities.map( ( capability ) => ( {
		...capability,
		browserVersion: 'stable'
	} ) ),
	mochaOpts: {
		...wdioDefaults.mochaOpts,
		retries: 0
	}
};
