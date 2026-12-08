/**
 * WPCafe 訂位表單補中文（2026-11-29 階段 5）。
 * WordPress 的翻譯（inc/wpcafe-zh.php）管不到的部分，在畫面出現時換成中文：
 * - 日曆（react-day-picker，用自己的 en-US 月份與星期名）：月份選單、星期標頭、每一天的 aria-label、上／下個月按鈕
 * - 完成畫面：訂位狀態 Pending／Confirmed、「已為您保留座位」那句的英文標點、確認頁空白備註的 N/A
 * - 通知區的 aria-label
 * 只改文字與 aria-label，不動 WPCafe 的程式與資料。
 */
( function () {
	var root = document.getElementById( 'reserve' );
	if ( ! root ) { return; }

	// ---------- 延後載入 WPCafe（inc/wpcafe-lazy.php 把它的腳本改成 type="text/plain"）----------
	var started = false;
	// 2026-12-03 使用者：「表單好像會很久才跑出來」（模擬一般網路，捲到訂位區後約 5.4 秒）。原因：腳本一支執行完才下載下一支，
	// WPCafe 執行後又再一支一支去抓表單用的分塊。改成：一開始就用 preload 同時下載全部腳本和表單會用到的分塊（執行順序不變），
	// 而且訪客第一次捲動或點擊就開始載（不用等捲到訂位區附近）；Lighthouse 不會捲動，所以不影響首屏分數
	var CHUNKS = ['1213.20d34a70', 'common-83637d9b.b65853d1', 'common-1a8fd494.4a1389e2', 'common-ef8a24ff.b629ad98', 'common-d1e7a7dc.5023b75a', 'common-a6e3c14d.fe2119ec', 'common-7ae94da2.6438db68', 'common-a349378c.abab9fbe', 'common-f413f2d5.18777c3f', 'common-947bf6d1.4f6ff594', 'common-1648e2f5.2817336b', 'common-6a3b8705.3613aa96', 'common-9a8b795a.ec698a10', '3592.0f54d8f8', '1826.6c635a17', '9013.2ea9b5c6']; // 跟 tools/build-static.sh 複製的分塊同一份清單（WPCafe 3.1.0）
	var preload = function ( href ) {
		if ( ! href || document.querySelector( 'link[rel=preload][href="' + href + '"]' ) ) { return; }
		var l = document.createElement( 'link' ); l.rel = 'preload'; l.as = 'script'; l.href = href; document.head.appendChild( l );
	};
	function loadWpcafe() {
		if ( started ) { return; }
		started = true;
		document.querySelectorAll( 'link[data-kuri-lazy-css]' ).forEach( function ( l ) { l.href = l.dataset.href; } );
		var list = Array.prototype.slice.call( document.querySelectorAll( 'script[data-kuri-lazy]' ) );
		list.forEach( function ( s ) { preload( s.dataset.src ); } );
		var main = list.filter( function ( s ) { return s.dataset.src && s.dataset.src.indexOf( '/wp-cafe/' ) > -1; } )[ 0 ];
		if ( main ) {
			var base = main.dataset.src.slice( 0, main.dataset.src.indexOf( '/wp-cafe/' ) + 9 ) + 'assets/build/chunks/js/';
			CHUNKS.forEach( function ( c ) { preload( base + c + '.js' ); } );
		}
		( function next() {
			var old = list.shift();
			if ( ! old ) { return; }
			var s = document.createElement( 'script' );
			Array.prototype.forEach.call( old.attributes, function ( a ) { if ( a.name !== 'type' && a.name !== 'data-kuri-lazy' && a.name !== 'data-src' ) { s.setAttribute( a.name, a.value ); } } );
			if ( old.dataset.src ) {
				s.src = old.dataset.src; s.async = false;
				s.onload = s.onerror = next;
				old.replaceWith( s );
			} else {
				s.text = old.textContent;
				// WPCafe 的翻譯對照表是空的時候，會照檔名規則逐一下載每個分塊的翻譯 JSON（沒有 zh_TW，全部 404）。
				// 中文已經由 inc/wpcafe-zh.php 交給 wp.i18n，這裡把對照表設成非空，它就不會去猜檔名
				if ( old.id === 'wpcafe-i18n-js-after' ) { s.text += ';try{var st=window.wpCafeI18nLoader.state;if(!st.translationMap||!Object.keys(st.translationMap).length){st.translationMap={none:""};}}catch(e){}'; }
				old.replaceWith( s );
				next();
			}
		} )();
	}
	if ( location.hash === '#reserve' || ! ( 'IntersectionObserver' in window ) ) {
		loadWpcafe();
	} else {
		var lio = new IntersectionObserver( function ( es ) { if ( es[ 0 ].isIntersecting ) { lio.disconnect(); loadWpcafe(); } }, { rootMargin: '1200px 0px' } );
		lio.observe( root );
		document.addEventListener( 'click', function ( e ) { var a = e.target.closest && e.target.closest( 'a[href$="#reserve"]' ); if ( a ) { loadWpcafe(); } } );
		[ 'scroll', 'pointerdown', 'touchstart', 'keydown' ].forEach( function ( ev ) { addEventListener( ev, loadWpcafe, { once: true, passive: true } ); } );
	}
	if ( ! window.MutationObserver ) { return; }
	var MONTHS = { January: 1, February: 2, March: 3, April: 4, May: 5, June: 6, July: 7, August: 8, September: 9, October: 10, November: 11, December: 12 };
	var WD = { Sunday: '日', Monday: '一', Tuesday: '二', Wednesday: '三', Thursday: '四', Friday: '五', Saturday: '六' };
	var SHORT = { Su: '日', Mo: '一', Tu: '二', We: '三', Th: '四', Fr: '五', Sa: '六' };
	var LABEL = {
		'Go to the Previous Month': '上個月', 'Go to the Next Month': '下個月', 'Choose the Month': '選擇月份', 'Choose the Year': '選擇年份',
		'Navigation bar': '切換月份', 'Notifications alt+T': '通知（alt+T）'
	};
	var EN = /^en/.test( document.documentElement.lang ); // 英文頁（2026-12-08）：WPCafe 原文就是英文，只換訂位狀態的說明，日曆、標點不動
	var TEXT = EN ? { Pending: 'Pending (we will email you once it is confirmed)', 'N/A': '—' } : { Pending: '待確認（店家確認後會寄 Email 通知）', Confirmed: '已確認', Cancelled: '已取消', 'N/A': '（無）' };
	function day( label ) {
		var m = /^(Today, )?(\w+day), (\w+) (\d+)(?:st|nd|rd|th), (\d{4})(, selected)?$/.exec( label );
		if ( ! m || ! MONTHS[ m[ 3 ] ] ) { return null; }
		return ( m[ 1 ] ? '今天，' : '' ) + m[ 5 ] + ' 年 ' + MONTHS[ m[ 3 ] ] + ' 月 ' + m[ 4 ] + ' 日（' + WD[ m[ 2 ] ] + '）' + ( m[ 6 ] ? '，已選' : '' );
	}
	function month( s ) {
		var m = /^(\w+) (\d{4})$/.exec( s );
		if ( m && MONTHS[ m[ 1 ] ] ) { return m[ 2 ] + ' 年 ' + MONTHS[ m[ 1 ] ] + ' 月'; }
		return MONTHS[ s ] ? MONTHS[ s ] + ' 月' : null;
	}
	function fixText( node ) {
		var s = node.nodeValue, t = s.trim(), r = null;
		if ( ! t || ! /[A-Za-z]/.test( t ) ) {
			// 完成畫面那句：「名字, 已為您保留座位： 日期 ， 時間.」→「名字，已為您保留座位：日期 時間。」
			return;
		}
		if ( TEXT[ t ] ) { r = TEXT[ t ]; } else if ( EN ) { r = null; } else if ( SHORT[ t ] && node.parentElement.closest( '[data-slot=calendar]' ) ) { r = SHORT[ t ]; } else if ( node.parentElement.closest( '[data-slot=calendar]' ) ) { r = month( t ); }
		if ( r ) { node.nodeValue = s.replace( t, r ); }
	}
	function fixSentence( el ) {
		// 「已為您保留座位」所在的段落：英文逗號、句點改成全形，拿掉多餘空白
		if ( el.dataset.kuriFixed ) { return; }
		var s = el.textContent;
		if ( s.indexOf( '已為您保留座位' ) < 0 ) { return; }
		el.dataset.kuriFixed = '1';
		var w = document.createTreeWalker( el, NodeFilter.SHOW_TEXT ), n;
		while ( ( n = w.nextNode() ) ) {
			n.nodeValue = n.nodeValue.replace( /\s*,\s*/g, '，' ).replace( /：\s*/g, '：' ).replace( /\s*，\s*/g, '，' ).replace( /\.\s*$/, '。' );
		}
	}
	function scan( base ) {
		var w = document.createTreeWalker( base, NodeFilter.SHOW_TEXT ), n;
		while ( ( n = w.nextNode() ) ) { fixText( n ); }
		if ( ! EN ) { base.querySelectorAll( '[aria-label]' ).forEach( function ( el ) {
			var a = el.getAttribute( 'aria-label' ), r = LABEL[ a ] || ( WD[ a ] ? '星期' + WD[ a ] : null ) || day( a ) || month( a );
			if ( r ) { el.setAttribute( 'aria-label', r ); }
		} );
		base.querySelectorAll( 'option' ).forEach( function ( o ) { var r = month( o.textContent.trim() ); if ( r ) { o.textContent = r; } } );
		base.querySelectorAll( 'p, div, span' ).forEach( function ( el ) { if ( el.children.length < 6 && el.textContent.indexOf( '已為您保留座位' ) >= 0 && ! el.querySelector( 'p, div' ) ) { fixSentence( el ); } } ); }
		// 時段、人數的下拉按鈕（Radix）沒有名稱，螢幕報讀器只念「按鈕」：用欄位標籤補 aria-label
		// 用 aria-labelledby 指向「欄位標籤＋按鈕自己」，報讀器會念「時段 15:30」（aria-label 會蓋掉目前選的值）
		root.querySelectorAll( 'button[role=combobox]:not([aria-labelledby])' ).forEach( function ( btn, i ) {
			var f = btn.closest( '.wpc-rf-field, [class*=field]' ), lab = f && f.querySelector( 'label' );
			if ( ! lab ) { return; }
			if ( ! lab.id ) { lab.id = 'kuri-lab-' + i; }
			if ( ! btn.id ) { btn.id = 'kuri-cb-' + i; }
			btn.setAttribute( 'aria-labelledby', lab.id + ' ' + btn.id );
		} );
		if ( ! EN ) { base.querySelectorAll( '[lang="en-US"]' ).forEach( function ( el ) { el.setAttribute( 'lang', 'zh-Hant-TW' ); } ); }
	}
	var busy = false;
	var mo = new MutationObserver( function () {
		if ( busy ) { return; }
		busy = true;
		requestAnimationFrame( function () {
			mo.disconnect();
			scan( document.body ); // 日曆、通知是掛在 body 底下的彈出層，不在 #reserve 裡
			mo.observe( document.body, { childList: true, subtree: true, characterData: true } );
			busy = false;
		} );
	} );
	scan( document.body );
	mo.observe( document.body, { childList: true, subtree: true, characterData: true } );
} )();
