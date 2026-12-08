import Page from 'wdio-mediawiki/Page.js';
import { waitForModuleState } from 'wdio-mediawiki/Util.js';

class WatchstarPage extends Page {
	get heading() {
		return $( '#firstHeading' );
	}

	get watchItem() {
		return $( '#ca-watch' );
	}

	get unwatchItem() {
		return $( '#ca-unwatch' );
	}

	get watchLink() {
		return this.watchItem.$( 'a' );
	}

	get unwatchLink() {
		return this.unwatchItem.$( 'a' );
	}

	get notification() {
		return $( '.mw-notification-area .mw-notification' );
	}

	async open( title ) {
		await super.openTitle( title );
		await waitForModuleState( 'mediawiki.page.watch.ajax' );
	}

	async watch() {
		await this.watchLink.click();
		await this.unwatchItem.waitForExist();
	}

	async unwatch() {
		await this.unwatchLink.click();
		await this.watchItem.waitForExist();
	}
}

export default new WatchstarPage();
