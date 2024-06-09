"use strict";

window.liquidElements = $ => {
    window.$liquidWindow = $(window);
    window.$liquidBody = $('body');
    window.$liquidContents = $('#dt-site-content');
};
liquidElements(jQuery);
window.liquidCheckedFonts = [];
window.liquidIsMobile = function () {
    return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 0 || navigator.platform === 'iPad';
};
if (liquidIsMobile()) {
    document.documentElement.classList.add('vc_mobile');
    document.body.setAttribute('data-elementor-device-mode', 'mobile');
}
;
window.liquidMobileNavBreakpoint = function () {
    if (window.liquidParams && window.liquidParams.mobileNavBreakpoint) {
        return window.liquidParams.mobileNavBreakpoint;
    } else {
        return $liquidBody.data('mobile-nav-breakpoint') || 1199;
    }
};
window.liquidWindowWidth = function () {
    return window.innerWidth;
};
window.liquidSlugify = function (str) {
    return String(str).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase().replace(/[^a-z0-9 -]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-');
};
const restArguments = function (func, startIndex) {
    startIndex = startIndex == null ? func.length - 1 : +startIndex;
    return function () {
        var length = Math.max(arguments.length - startIndex, 0),
            rest = Array(length),
            index = 0;
        for (; index < length; index++) {
            rest[index] = arguments[index + startIndex];
        }
        switch (startIndex) {
            case 0:
                return func.call(this, rest);
            case 1:
                return func.call(this, arguments[0], rest);
            case 2:
                return func.call(this, arguments[0], arguments[1], rest);
        }
        var args = Array(startIndex + 1);
        for (index = 0; index < startIndex; index++) {
            args[index] = arguments[index];
        }
        args[startIndex] = rest;
        return func.apply(this, args);
    };
};
const liquidDelay = restArguments(function (func, wait, args) {
    return setTimeout(function () {
        return func.apply(null, args);
    }, wait);
});
window.liquidDebounce = function (func, wait, immediate) {
    var timeout, result;
    var later = function (context, args) {
        timeout = null;
        if (args) result = func.apply(context, args);
    };
    var debounced = restArguments(function (args) {
        if (timeout) clearTimeout(timeout);
        if (immediate) {
            var callNow = !timeout;
            timeout = setTimeout(later, wait);
            if (callNow) result = func.apply(this, args);
        } else {
            timeout = liquidDelay(later, wait, this, args);
        }
        return result;
    });
    debounced.cancel = function () {
        clearTimeout(timeout);
        timeout = null;
    };
    return debounced;
};

class LiquidIO {
    constructor(el, callback, opts = {}) {
        this.el = el;
        this.opts = opts;
        this.setupIO(callback);
    }

    setupIO(callback) {
        new IntersectionObserver(([entry], observer) => {
            if (entry.isIntersecting && callback) {
                if (this.opts.disconnect) {
                    observer.disconnect();
                }
                callback();
            }
        }, {
            ...this.opts
        }).observe(this.el);
    }
}
//******************************* liquidSlideElement *******************************
(function ($) {
    'use strict';

    const pluginName = 'liquidSlideElement';
    let defaults = {
        hiddenElement: null,
        visibleElement: null,
        hiddenElementOnHover: null,
        alignMid: false,
        waitForSplitText: false,
        disableOnMobile: false,
        triggerElement: 'self'
    };

    class Plugin {
        constructor(element, options) {
            this._defaults = defaults;
            this._name = pluginName;
            this.options = {
                ...defaults,
                ...options
            };
            this.element = element;
            this.$element = $(element);
            this.$triggerElement = this.options.triggerElement === 'self' ? this.$element : this.$element.closest(this.options.triggerElement);
            this.timeline = gsap.timeline();
            if (this.options.waitForSplitText) {
                const $splitTextEls = this.$element.find('[data-split-text]');
                const promises = [];
                if ($splitTextEls.length) {
                    $splitTextEls.liquidSplitText({
                        forceApply: true
                    });
                    $splitTextEls.each((i, el) => {
                        const $el = $(el);
                        const splitTextData = $el.data('plugin_liquidSplitText');
                        if (splitTextData) {
                            promises.push(splitTextData.splitDonePormise);
                        }
                    });
                }
                if (promises.length > 0) {
                    Promise.all(promises).then(this.init.bind(this));
                }
            } else {
                this.init();
            }
        }

        init() {
            this.getElements();
            if (!this.$hiddenElement.length || !this.$visibleElement.length) {
                return;
            }
            imagesLoaded(this.element, () => {
                this.hiddenElementHeight = this.getHiddenElementHeight();
                this.$element.addClass('hide-target');
                this.createTimeline();
                this.moveElements();
                this.eventListeners();
            });
        }

        getElements() {
            this.$hiddenElement = $(this.options.hiddenElement, this.element);
            this.$visibleElement = $(this.options.visibleElement, this.element);
            this.$hiddenElementOnHover = $(this.options.hiddenElementOnHover, this.element);
            this.$hiddenElement.wrap('<div class="ld-slideelement-hidden" />').wrap('<div class="ld-slideelement-hidden-inner" />');
            this.$visibleElement.wrap('<div class="ld-slideelement-visible" />').wrap('<div class="ld-slideelement-visible-inner" />');
            this.$hiddenElementWrap = this.$hiddenElement.closest('.ld-slideelement-hidden');
            this.$hiddenElementInner = this.$hiddenElement.closest('.ld-slideelement-hidden-inner');
            this.$visibleElementWrap = this.$visibleElement.closest('.ld-slideelement-visible');
            this.$visibleElementInner = this.$visibleElement.closest('.ld-slideelement-visible-inner');
        }

        getHiddenElementHeight() {
            let height = 0;
            $.each(this.$hiddenElement, (i, element) => {
                height += $(element).outerHeight(true);
            });
            return height;
        }

        getHiddenElementChilds() {
            return this.$hiddenElementInner.children().map((i, childElement) => childElement.parentElement);
        }

        getVisibleElementChilds() {
            return this.$visibleElementInner.children().map((i, childElement) => childElement.parentElement);
        }

        moveElements() {
            const translateVal = this.options.alignMid ? this.hiddenElementHeight / 2 : this.hiddenElementHeight;
            this.$visibleElementWrap.css({
                transform: `translateY(${translateVal}px)`
            });
            this.$hiddenElementWrap.css({
                transform: `translateY(${translateVal}px)`
            });
        }

        createTimeline() {
            const {
                options
            } = this;
            const childElements = [...this.getVisibleElementChilds(), ...this.getHiddenElementChilds()];
            let translateVal = options.alignMid ? this.hiddenElementHeight / 2 : this.hiddenElementHeight;
            if (options.hiddenElementOnHover) {
                const elementHeight = this.$hiddenElementOnHover.outerHeight(true);
                translateVal = options.alignMid ? (this.hiddenElementHeight + elementHeight) / 2 : this.hiddenElementHeight + elementHeight;
            }
            this.timeline.to(childElements, {
                y: translateVal * -1,
                opacity: (i, element) => {
                    if ($(element).is($(this.$hiddenElementOnHover).parent())) {
                        return 0;
                    }
                    return 1;
                },
                ease: 'power3.out',
                duration: 0.65,
                stagger: 0.065
            }).pause();
        }

        eventListeners() {
            const onResize = liquidDebounce(this.onWindowResize.bind(this), 500);
            this.$triggerElement.on('mouseenter.lqdSlideElementOnHover', this.onMouseEnter.bind(this));
            this.$triggerElement.on('mouseleave.lqdSlideElementOnHover', this.onMouseLeave.bind(this));
            $(window).on('resize.lqdSlideElementOnResize', onResize);
        }

        onMouseEnter() {
            this.timeline.play();
        }

        onMouseLeave() {
            this.timeline.reverse();
        }

        onWindowResize() {
            this.hiddenElementHeight = this.getHiddenElementHeight();
            this.moveElements();
        }

        destroy() {
            this.$triggerElement.off('mouseenter.lqdSlideElementOnHover mouseleave.lqdSlideElementOnHover');
            $(window).off('resize.lqdSlideElementOnResize');
        }
    }

    $.fn[pluginName] = function (options) {
        return this.each(function () {
            const pluginOptions = {
                ...$(this).data('slideelement-options'),
                ...options
            };
            if (pluginOptions.disableOnMobile && liquidIsMobile()) {
                return;
            }
            if (!$.data(this, "plugin_" + pluginName)) {
                $.data(this, "plugin_" + pluginName, new Plugin(this, pluginOptions));
            }
        });
    };
})(jQuery);
jQuery(document).ready(function ($) {
    const $elements = $('[data-slideelement-onhover]').filter((i, element) => {
        return !$(element).parents('[data-custom-animations]').length && !element.hasAttribute('data-custom-animations') && element.clientHeight > 0;
    });
    $elements.liquidSlideElement();
});

//******************************* liquidCustomAnimations *******************************
(function ($) {
    'use strict';

    const pluginName = 'liquidCustomAnimations';
    let defaults = {
        delay: 160,
        startDelay: 0,
        direction: 'forward',
        duration: 1600,
        ease: 'power4.out',
        animationTarget: 'this',
        addPerspective: true,
        perspectiveVal: 1400,
        initValues: {
            x: 0,
            y: 0,
            z: 0,
            rotationX: 0,
            rotationY: 0,
            rotationZ: 0,
            scaleX: 1,
            scaleY: 1,
            skewX: 0,
            skewY: 0,
            opacity: 1,
            transformOriginX: 50,
            transformOriginY: 50,
            transformOriginZ: '0px'
        },
        animations: {
            transformOriginX: 50,
            transformOriginY: 50,
            transformOriginZ: '0px'
        },
        randomizeInitValues: false,
        randomizeTargets: false,
        clearProps: 'transform,opacity,transform-origin'
    };

    class Plugin {
        constructor(element, options) {
            this._defaults = defaults;
            this._name = pluginName;
            this.options = {
                ...defaults,
                ...options
            };
            this.options.duration = this.options.duration / 1000;
            this.options.offDuration = this.options.offDuration / 1000;
            this.options.offDelay = this.options.offDelay / 1000;
            this.options.delay = this.options.delay / 1000;
            this.options.startDelay = this.options.startDelay / 1000;
            this.element = element;
            this.$element = $(element);
            this.animationTargets = [];
            this.animationsTimeline = null;
            this.animationsStarted = false;
            this.needPerspective = this.options.addPerspective && this._needPerspective();
            this.animationsInitiatedPromise = new Promise(resolve => {
                this.$element.on('lqdanimationsinitiated', resolve.bind(this, this));
            });
            this.animationsDonePromise = new Promise(resolve => {
                this.$element.on('lqdanimationsdone', resolve.bind(this, this));
            });
            new IntersectionObserver(([entry], observer) => {
                if (entry.isIntersecting) {
                    observer.disconnect();
                    this._build();
                }
            }, {
                rootMargin: '8%'
            }).observe(this.element);
        }

        _build() {
            const $rowBgParent = this.$element.closest('[data-row-bg]');
            const $slideshowBgParent = this.$element.closest('[data-slideshow-bg]');
            const promises = [];
            if (!this.element.classList.contains('vc_row')) {
                const $splitTextEls = this.$element.find('[data-split-text]');
                if (this.element.hasAttribute('data-split-text')) {
                    $splitTextEls.push(this.element);
                }
                if ($splitTextEls.length) {
                    $splitTextEls.each((i, el) => {
                        const $el = $(el);
                        $el.liquidSplitText({
                            forceApply: true
                        });
                        const prom = $el.data('plugin_liquidSplitText');
                        prom && promises.push(prom.splitDonePormise);
                    });
                }
            }
            if ($rowBgParent.length) {
                const prom = $rowBgParent.data('plugin_liquidRowBG');
                prom && promises.push(prom.rowBgInitPromise);
            }
            if ($slideshowBgParent.length) {
                const prom = $slideshowBgParent.data('plugin_liquidSlideshowBG');
                prom && promises.push(prom.slideshowBgInitPromise);
            }
            if (promises.length > 0) {
                Promise.all(promises).then(() => {
                    this._init();
                });
            } else {
                this._init();
            }
        }

        _init() {
            this._getAnimationTargets();
            this._createTimeline();
            this._initValues();
            this._runAnimations();
            this._initPlugins();
        }

        _getAnimationTargets() {
            const {
                animationTarget
            } = this.options;
            let targets = null;
            switch (animationTarget) {
                case 'this':
                    targets = this.element;
                    break;
                case 'all-childs':
                    targets = this._getChildElments();
                    break;
                default:
                    targets = this.element.querySelectorAll(animationTarget);
                    break;
            }
            this.animationTargets = Array.from(targets);
        }

        _getChildElments() {
            let $childs = this.$element.children();
            return this._getInnerChildElements($childs);
        }

        _getInnerChildElements(elements) {
            const elementsArray = [];
            let $elements = $(elements).map((i, element) => {
                const $element = $(element);
                if ($element.hasClass('vc_inner') || $element.hasClass('vc_vc_row_inner')) {
                    return $element.find('.wpb_wrapper').children().get();
                } else if ($element.hasClass('row')) {
                    return $element.find('.dt-column').children().get();
                } else if ($element.hasClass('ld-slideelement-visible') || $element.hasClass('ld-slideelement-hidden')) {
                    return $element.children().children().get();
                } else if ($element.hasClass('elementor-container')) {
                    return $element.children('.elementor-column').get();
                } else if ($element.hasClass('elementor-widget-wrap')) {
                    return $element.children('.elementor-element').get();
                } else {
                    return $element.not('style, .dt-exclude-parent-ca').get();
                }
            });
            $.each($elements, (i, element) => {
                const $element = $(element);
                if (element.hasAttribute('data-custom-animations')) {
                    return elementsArray.push(element);
                }
                if (element.querySelector('[data-custom-animations]')) {
                    return element.querySelectorAll('[data-custom-animations]').forEach(el => {
                        elementsArray.push(el);
                    });
                }
                if (element.tagName === 'UL') {
                    return $.each($element.children(), (i, li) => {
                        elementsArray.push(li);
                    });
                }
                if (element.classList.contains('dt-custom-menu')) {
                    return $.each($element.find('> ul > li'), (i, li) => {
                        elementsArray.push(li);
                    });
                }
                if (element.classList.contains('accordion')) {
                    return $.each($element.children(), (i, accordionItem) => {
                        elementsArray.push(accordionItem);
                    });
                }
                if (element.classList.contains('vc_inner') || element.classList.contains('vc_vc_row_inner')) {
                    return $.each($element.find('.wpb_wrapper'), (i, innerColumn) => {
                        elementsArray.push(innerColumn);
                    });
                }
                if (element.classList.contains('row')) {
                    return $.each($element.find('.dt-column'), (i, innerColumn) => {
                        elementsArray.push(innerColumn);
                    });
                }
                if (element.classList.contains('dt-pb-container')) {
                    return $.each($element.find('.dt-pb'), (i, processBoxElement) => {
                        elementsArray.push(processBoxElement);
                    });
                }
                if ($element.find('[data-split-text]').length || element.hasAttribute('data-split-text')) {
                    if (element.classList.contains('btn') || element.classList.contains('vc_ld_button')) {
                        return elementsArray.push($element[0]);
                    } else {
                        return $.each($element.find('.split-inner'), (i, splitInner) => {
                            const $innerSplitInner = $(splitInner).find('.split-inner');
                            if ($innerSplitInner.length) {
                                elementsArray.push($innerSplitInner[0]);
                            } else {
                                elementsArray.push(splitInner);
                            }
                        });
                    }
                }
                if (!element.classList.contains('vc_empty_space') && !element.classList.contains('ld-empty-space') && !element.classList.contains('vc_ld_spacer') && !element.classList.contains('ld-particles-container') && !element.classList.contains('elementor-widget-spacer') && !element.hasAttribute('data-split-text') && element.tagName !== 'STYLE') {
                    return elementsArray.push($element[0]);
                }
            });
            return elementsArray;
        }

        _needPerspective() {
            const initValues = this.options.initValues;
            const valuesNeedPerspective = ["z", "rotationX", "rotationY"];
            let needPerspective = false;
            for (let prop in initValues) {
                for (let i = 0; i <= valuesNeedPerspective.length - 1; i++) {
                    const val = valuesNeedPerspective[i];
                    if (prop === val) {
                        needPerspective = true;
                        break;
                    }
                }
            }
            return needPerspective;
        }

        _generateRandomValues(valuesObject) {
            const obj = {
                ...valuesObject
            };
            for (const ky in valuesObject) {
                if (ky.search('transformOrigin') < 0 && ky.search('opacity') < 0) {
                    obj[ky] = () => gsap.utils.random(0, valuesObject[ky]);
                }
                ;
            }
            return obj;
        }

        _createTimeline() {
            const {
                ease,
                duration,
                clearProps
            } = this.options;
            this.animationsTimeline = gsap.timeline({
                defaults: {
                    duration,
                    ease,
                    clearProps
                },
                onComplete: this._onTimelineAnimationComplete.bind(this)
            });
        }

        _initValues() {
            const {
                options
            } = this;
            const {
                randomizeInitValues,
                initValues
            } = options;
            const $animationTargets = $(this.animationTargets);
            const initProps = !randomizeInitValues ? initValues : this._generateRandomValues(initValues);
            $animationTargets.css({
                transition: 'none',
                transitionDelay: 0
            }).addClass('will-change');
            if (this.needPerspective) {
                $animationTargets.parent().parent().addClass('perspective');
                $animationTargets.each((i, animTarget) => {
                    const $animTarget = $(animTarget);
                    if (!$animTarget.hasClass('dt-imggrp-single')) {
                        $animTarget.parent().addClass('transform-style-3d');
                    }
                });
            }
            gsap.set(this.animationTargets, {
                ...initProps
            });
            this.element.classList.add('ca-initvalues-applied');
            this.$element.trigger('lqdanimationsinitiated', this);
        }

        async _runAnimations() {
            const {
                delay,
                startDelay,
                animations,
                direction
            } = this.options;
            const stagger = {
                from: direction,
                each: delay
            };
            if (direction === 'forward') {
                stagger['from'] = 'start';
            } else if (direction === 'backward') {
                stagger['from'] = 'end';
            }
            this.animationsTimeline.to(this.animationTargets, {
                ...animations,
                stagger,
                delay: startDelay,
                onStart: () => {
                    this.animationsStarted = true;
                },
                onComplete: this._onUnitsAnimationsComplete,
                onCompleteParams: [this.animationTargets]
            });
        }

        _onTimelineAnimationComplete() {
            if (this.needPerspective) {
                $(this.animationTargets).parent().parent().removeClass('perspective');
                $(this.animationTargets).parent().removeClass('transform-style-3d');
            }
            this.$element.addClass('dt-animations-done');
            this.$element.trigger('lqdanimationsdone', this);
        }

        _onUnitsAnimationsComplete(animationTargets) {
            animationTargets.forEach(element => {
                element.style.transition = '';
                element.style.transitionDelay = '';
                element.classList.remove('will-change');
                if (element.classList.contains('split-inner')) {
                    element.parentElement.classList.add('dt-unit-animation-done');
                } else {
                    element.classList.add('dt-unit-animation-done');
                }
            });
        }

        _initPlugins() {
            this.$element.find('[data-slideelement-onhover]').filter((i, element) => {
                return element.clientHeight > 0;
            }).liquidSlideElement();
            this.element.hasAttribute('data-slideelement-onhover') && this.$element.liquidSlideElement();
        }

        destroy() {
            this.element.classList.remove('ca-initvalues-applied', 'dt-animations-done', 'transform-style-3d');
            this.animationTargets.forEach(target => {
                if (!target.vars) {
                    target.classList.remove('will-change');
                    if (target.classList.contains('split-inner')) {
                        target.parentElement.classList.remove('dt-unit-animation-done');
                    } else {
                        target.classList.remove('dt-unit-animation-done');
                    }
                    gsap.set(target, {
                        clearProps: 'all'
                    });
                } else {
                    this.animationsTimeline.killTweensOf(target);
                }
            });
            if (this.animationsTimeline) {
                this.animationsTimeline.kill();
                this.animationsTimeline.clear();
            }
            $.data(this.element, 'plugin_' + pluginName, null);
        }
    }

    $.fn[pluginName] = function (options) {
        return this.each(function () {
            const $this = $(this);
            const plugin = `plugin_${pluginName}`;
            const pluginOptions = {
                ...$this.data('ca-options'),
                ...options
            };
            let {
                initValues,
                animations
            } = pluginOptions;

            function handleTransformOrigins(opts) {
                if (!opts) return;
                const {
                    transformOriginX,
                    transformOriginY,
                    transformOriginZ
                } = opts;
                if (transformOriginX && typeof transformOriginX === 'number') {
                    opts.transformOriginX = transformOriginX + '%';
                }
                if (transformOriginY && typeof transformOriginY === 'number') {
                    opts.transformOriginY = transformOriginY + '%';
                }
                if (transformOriginZ && typeof transformOriginZ === 'number') {
                    opts.transformOriginZ = transformOriginZ + '%';
                }
                if (transformOriginX && transformOriginY && transformOriginZ) {
                    opts.transformOrigin = `${opts.transformOriginX} ${opts.transformOriginY} ${opts.transformOriginZ}`;
                    delete opts.transformOriginX;
                    delete opts.transformOriginY;
                    delete opts.transformOriginZ;
                }
                return opts;
            }

            initValues = handleTransformOrigins(initValues);
            animations = handleTransformOrigins(animations);
            if (!$.data(this, plugin)) {
                $.data(this, `plugin_${pluginName}`, new Plugin(this, pluginOptions));
            }
        });
    };
})(jQuery);
jQuery(document).ready(function ($) {
    const anims = $('[data-custom-animations]').filter((i, element) => {
        const $element = $(element);
        const stackOptions = $liquidContents.length && $liquidContents[0].getAttribute('data-stack-options');
        const stackDisableOnMobile = stackOptions && JSON.parse(stackOptions).disableOnMobile === true;
        return (!stackOptions || stackOptions && stackDisableOnMobile && (liquidIsMobile() || liquidWindowWidth() <= liquidMobileNavBreakpoint())) && !$element.hasClass('carousel-items');
    }).get().reverse();
    if (anims.length < 1) {
        return;
    }
    ;
    if (liquidIsMobile() && document.body.hasAttribute('data-disable-animations-onmobile')) {
        return $(anims).addClass('ca-initvalues-applied');
    }
    ;
    if ($liquidBody.hasClass('dt-preloader-activated') && $('.dt-preloader-wrap').length) {
        document.addEventListener('dt-preloader-anim-done', () => {
            $(anims).liquidCustomAnimations();
        });
    } else {
        $(anims).liquidCustomAnimations();
    }
});

//******************************* liquidTextRotator *******************************
(function ($) {
    'use strict';

    const pluginName = 'liquidTextRotator';
    let defaults = {
        delay: 2,
        duration: 0.8,
        easing: 'power4.inOut',
        animationType: 'slide',
        marquee: false
    };

    class Plugin {
        constructor(element, options) {
            this.element = element;
            this.$element = $(element);
            this.options = $.extend({}, defaults, options);
            this._defaults = defaults;
            this._name = pluginName;
            this.activeKeywordIndex = 0;
            this.nextKeywordIndex = 1;
            this.isFirstItterate = true;
            this.basicAnimationTimeline = null;
            this.basicAnimationsResetTimeout = null;
            this.$keywordsContainer = null;
            this.keywordsContainer = null;
            this.$keywords = null;
            this.keywordsLength = 0;
            this.keywordsDimensions = [];
            this.slideInTimeout = null;
            this.slideOutTimeout = null;
            this.prevWindowWidth = window.innerWidth;
            this.build();
        }

        async init() {
            await this._measure();
            await this._onFontsLoad();
        }

        _measure() {
            return fastdomPromised.measure(() => {
                const styles = getComputedStyle(this.element);
                this.fontInfo.elementFontFamily = styles.fontFamily.replace(/"/g, '').replace(/'/g, '').split(',')[0];
                this.fontInfo.elementFontWeight = styles.fontWeight;
                this.fontInfo.elementFontStyle = styles.fontStyle;
                this.fontInfo.fontFamilySlug = window.liquidSlugify(this.fontInfo.elementFontFamily);
            });
        }

        _onFontsLoad() {
            return fastdomPromised.measure(() => {
                if (window.liquidCheckedFonts.find(ff => ff === this.fontInfo.fontFamilySlug)) {
                    return this.build();
                }
                const font = new FontFaceObserver(this.fontInfo.elementFontFamily, {
                    weight: this.fontInfo.elementFontWeight,
                    style: this.fontInfo.elementFontStyle
                });
                font.load().finally(() => {
                    window.liquidCheckedFonts.push(this.fontInfo.fontFamilySlug);
                    this.build();
                });
            });
        }

        build() {
            const promises = [];
            const $customAnimationParent = this.$element.closest('[data-custom-animations]');
            const $customAnimationChild = this.$element.children('[data-custom-animations]');
            const $splitTextChild = this.$element.children('[data-split-text]');
            if (this.element.hasAttribute('data-split-text')) {
                const data = this.$element.data('plugin_liquidSplitText');
                data && promises.push(data.splitDonePormise);
            }
            if ($splitTextChild.length) {
                const data = $splitTextChild.data('plugin_liquidSplitText');
                data && promises.push(data.splitDonePormise);
            }
            if ($customAnimationParent.length) {
                const data = $customAnimationParent.data('plugin_liquidCustomAnimations');
                data && promises.push(data.animationsDonePromise);
            }
            if ($customAnimationChild.length) {
                const data = $customAnimationChild.data('plugin_liquidCustomAnimations');
                data && promises.push(data.animationsDonePromise);
            }
            if (this.element.hasAttribute('data-custom-animations')) {
                const data = this.$element.data('plugin_liquidCustomAnimations');
                data && promises.push(data.animationsDonePromise);
            }
            if (promises.length) {
                Promise.all(promises).finally(() => {
                    this.init();
                });
            } else {
                this.init();
            }
        }

        async init() {
            this._handleWindowResize = liquidDebounce(this._handleWindowResize.bind(this), 350);
            this.$keywordsContainer = $('.txt-rotate-keywords', this.element);
            if (!this.$keywordsContainer.length) {
                return console.warn('Could not find keywords container');
            }
            ;
            this.keywordsContainer = this.$keywordsContainer[0];
            this.keywordsInner = this.keywordsContainer.querySelector('.txt-rotate-keywords-inner');
            this.$keywords = $('.txt-rotate-keyword', this.$keywordsContainer);
            this.$keywords.attr('class', 'txt-rotate-keyword').eq(0).addClass('active');
            this.keywordsLength = this.$keywords.length - 1;
            this.keywordsDimensions = await this.getKeywordsDimensions();
            this.setContainerWidth(0);
            this.initAnimations();
            this._windowResize();
            this.$element.addClass('text-rotator-activated');
        }

        async getKeywordsDimensions() {
            const promises = [];
            this.$keywords.each((i, keyword) => {
                const promise = new Promise(resolve => {
                    new IntersectionObserver(([entry], observer) => {
                        observer.disconnect();
                        const {
                            boundingClientRect: {
                                width,
                                height
                            }
                        } = entry;
                        resolve({
                            width,
                            height
                        });
                    }).observe(keyword);
                });
                promises.push(promise);
            });
            const widths = await Promise.all(promises);
            return widths;
        }

        updateActiveIndex() {
            this.activeKeywordIndex = this.activeKeywordIndex + 1 > this.keywordsLength ? 0 : this.activeKeywordIndex + 1;
        }

        updateNextIndex() {
            this.nextKeywordIndex = this.nextKeywordIndex + 1 > this.keywordsLength ? 0 : this.nextKeywordIndex + 1;
        }

        setActiveClass() {
            this.$keywords.removeClass('active');
            this.$keywords.eq(this.activeKeywordIndex).addClass('active');
        }

        setNextClass() {
            this.$keywords.removeClass('is-next');
            this.$keywords.eq(this.nextKeywordIndex).addClass('is-next');
        }

        setContainerWidth(index) {
            const keywordContainer = this.$keywordsContainer[0];
            if (this.options.animationType === 'list') {
                return keywordContainer.style.width = `${Math.max(...this.keywordsDimensions.map(dim => parseInt(dim.width, 10)))}px`;
            }
            keywordContainer.style.width = `${this.keywordsDimensions[index].width}px`;
        }

        slideInNextKeyword() {
            const $nextKeyword = this.$keywords.eq(this.nextKeywordIndex);
            const delay = this.isFirstItterate ? this.options.delay / 2 : this.options.delay;
            this.slideInTimeout = setTimeout(() => {
                this.setContainerWidth(this.nextKeywordIndex);
                $nextKeyword.removeClass('dt-keyword-slide-out').addClass('dt-keyword-slide-in');
                this.isFirstItterate = false;
                this.updateNextIndex();
                this.setNextClass();
                this.slideOutAciveKeyword();
                clearTimeout(this.slideInTimeout);
            }, delay * 1000);
        }

        slideOutAciveKeyword() {
            const $activeKeyword = this.$keywords.eq(this.activeKeywordIndex);
            const delay = this.isFirstItterate ? this.options.delay / 2 : this.options.delay;
            $activeKeyword.removeClass('dt-keyword-slide-in').addClass('dt-keyword-slide-out');
            this.updateActiveIndex();
            this.setActiveClass();
            this.slideOutTimeout = setTimeout(() => {
                this.slideInNextKeyword();
                clearTimeout(this.slideOutTimeout);
            }, delay * 1000);
        }

        buildBaiscAnimation() {
            this.$element.addClass('txt-rotator-basic');
            this.basicAnimationTimeline = gsap.timeline({
                easing: 'power2.inOut',
                onStart: () => {
                    this.isFirstItterate = false;
                    if (this.basicAnimationsResetTimeout) {
                        clearTimeout(this.basicAnimationsResetTimeout);
                    }
                    this.setContainerWidth(this.nextKeywordIndex);
                },
                onComplete: () => {
                    this.updateActiveIndex();
                    this.updateNextIndex();
                    this.setActiveClass();
                    this.setNextClass();
                    this.basicAnimationsResetTimeout = setTimeout(() => this.basicAnimationTimeline && this.basicAnimationTimeline.restart(), this.options.delay * 1000);
                }
            });
            this.$keywords.each((i, keyword) => {
                this.basicAnimationTimeline.to(keyword, {
                    duration: 0.125,
                    opacity: 1,
                    onStart: () => {
                        const $keyword = $(keyword);
                        this.$keywords.not($keyword).removeClass('active');
                        $keyword.addClass('active');
                    }
                });
            });
        }

        buildListAnimation() {
            const duration = 2;
            const visibleWords = parseInt(getComputedStyle(this.keywordsContainer).getPropertyValue('--visible-words'), 10);
            const totalHeight = this.keywordsDimensions.map(dim => dim.height).reduce((prevVal, newVal) => prevVal + newVal, 0);
            const listHeight = this.keywordsDimensions.slice(0, visibleWords).map(dim => dim.height).reduce((prevVal, newVal) => prevVal + newVal, 0);
            const totalKeywords = this.$keywords.length;
            const timer = gsap.delayedCall(this.options.delay, animateTo.bind(this));
            let currentKeyword = 1;
            let nextKeyword = currentKeyword + 1;
            let offset = 0;
            let wrapping = false;
            const mainTimeline = gsap.timeline({
                defaults: {
                    repeat: -1,
                    duration,
                    ease: 'none'
                },
                paused: true
            });
            this.keywordsInnerClone = this.keywordsInner.cloneNode(true);
            this.keywordsInnerClone.classList.add('txt-rotate-keywords-inner-clone', 'dt-overlay', 'flex-column');
            this.keywordsContainer.append(this.keywordsInnerClone);
            this.keywordsContainer.style.height = `${listHeight}px`;
            this.keywordsContainer.style.overflow = `hidden`;
            this.$keywords.add($(this.keywordsInnerClone).children()).each((i, keyword) => {
                i = i % totalKeywords;
                const keywordHeight = this.keywordsDimensions[i].height;
                const wrap = gsap.utils.wrap(keywordHeight * -1, totalHeight - keywordHeight);
                gsap.set(keyword, {
                    position: 'absolute',
                    y: offset
                });
                mainTimeline.to(keyword, {
                    y: `-=${totalHeight}`,
                    modifiers: {
                        y: gsap.utils.unitize(wrap)
                    }
                }, 0).add(`keyword-${i + 1}`, gsap.utils.mapRange(0, totalKeywords, 0, duration)(i));
                offset += keywordHeight;
            });
            const slideKeywordsInner = () => {
                gsap.set([this.keywordsInner, this.keywordsInnerClone], {
                    '--current-keyword-height': `${this.keywordsDimensions[currentKeyword - 1].height / 2 * -1}px`
                });
            };
            slideKeywordsInner();
            const scrubTimeline = (from, to) => {
                if (wrapping) {
                    return new gsap.timeline().add(mainTimeline.tweenFromTo(from, duration, {
                        duration: this.options.duration,
                        ease: this.options.easing
                    })).add(mainTimeline.tweenFromTo(0, to, {
                        duration: this.options.duration,
                        ease: this.options.easing,
                        immediateRender: false
                    }));
                }
                return mainTimeline.tweenFromTo(from, to, {
                    duration: this.options.duration,
                    ease: this.options.easing
                });
            };

            function animateTo() {
                timer && timer.restart(true);
                currentKeyword === totalKeywords ? wrapping = true : wrapping = false;
                if (!wrapping) {
                    scrubTimeline(`keyword-${currentKeyword}`, `keyword-${nextKeyword}`);
                } else {
                    scrubTimeline(`keyword-${totalKeywords}`, `keyword-${1}`);
                }
                slideKeywordsInner();
                currentKeyword = currentKeyword >= totalKeywords ? 1 : currentKeyword + 1;
                nextKeyword = currentKeyword === totalKeywords ? 1 : currentKeyword + 1;
            }
            ;
            animateTo();
        }

        initAnimations() {
            const {
                animationType
            } = this.options;
            switch (animationType) {
                case 'basic':
                    this.buildBaiscAnimation();
                    break;
                case 'list':
                    this.buildListAnimation();
                    break;
                default:
                    this.slideInNextKeyword();
            }
        }

        _windowResize() {
            $(window).on('resize.lqdTextRotator', this._handleWindowResize.bind(this));
        }

        _handleWindowResize() {
            if (this.prevWindowWidth === window.innerWidth) return;
            gsap.killTweensOf(this.$keywordsContainer[0]);
            this.keywordsInner && gsap.killTweensOf(this.keywordsInner);
            this.$keywords.each((i, keyword) => {
                gsap.killTweensOf(keyword);
            });
            if (this.keywordsInnerClone) {
                gsap.killTweensOf(this.keywordsInnerClone);
                $(this.keywordsInnerClone).children().each((i, keyword) => {
                    gsap.killTweensOf(keyword);
                });
            }
            this.destroy();
            this._onWindowResize();
            this.prevWindowWidth = window.innerWidth;
        }

        _onWindowResize() {
            this.activeKeywordIndex = 0;
            this.nextKeywordIndex = 1;
            this.isFirstItterate = true;
            this.basicAnimationTimeline = null;
            this.basicAnimationsResetTimeout = null;
            this.slideInTimeout && clearTimeout(this.slideInTimeout);
            this.slideOutTimeout && clearTimeout(this.slideOutTimeout);
            this.build();
        }

        destroy() {
            $(window).off('resize.lqdTextRotator');
            this.keywordsInnerClone && this.keywordsInnerClone.remove();
        }
    }

    $.fn[pluginName] = function (options) {
        return this.each(function () {
            const pluginOptions = {
                ...$(this).data('text-rotator-options'),
                ...options
            };
            if (!$.data(this, "plugin_" + pluginName)) {
                $.data(this, "plugin_" + pluginName, new Plugin(this, pluginOptions));
            }
        });
    };
})(jQuery);
jQuery(document).ready(function ($) {
    $('[data-text-rotator]').liquidTextRotator();
});

//******************************* liquidParticles *******************************
(function ($) {
    'use strict';

    const pluginName = 'liquidParticles';
    let defaults = {
        asBG: false,
        "particles": {
            "number": {
                "value": 40,
                "density": {
                    "enable": false,
                    "value_area": 800
                }
            },
            "color": {
                "value": ["#f7ccaf", "#f6cacd", "dbf5f8", "#c5d8f8", "#c5f8ce", "#f7afbd", "#b2d6ef", "#f1ecb7"]
            },
            "shape": {
                "type": "triangle"
            },
            "size": {
                "value": 55,
                "random": true,
                "anim": {
                    "enable": true,
                    "speed": 1
                }
            },
            "move": {
                "direction": "right",
                "attract": {
                    "enable": true
                }
            },
            "line_linked": {
                "enable": false
            }
        },
        "interactivity": {
            "events": {
                "onhover": {
                    "enable": false
                },
                "onclick": {
                    "enable": false
                }
            }
        }
    };

    class Plugin {
        constructor(element, options) {
            this._defaults = defaults;
            this._name = pluginName;
            this.options = {
                ...defaults,
                ...options
            };
            this.options.particles = {
                ...defaults.particles,
                ...options.particles
            };
            this.options.interactivity = {
                ...defaults.interactivity,
                ...options.interactivity
            };
            this.element = element;
            this.$element = $(element);
            this.build();
        }

        build() {
            this.id = this.element.id;
            if (this.options.interactivity.events.onhover || this.options.interactivity.events.onclick) {
                this.$element.removeClass('pointer-events-none');
                this.$element.addClass('pointer-events-auto');
            }
            this.asSectionBg();
            this.init();
        }

        init() {
            particlesJS(this.id, this.options);
        }

        asSectionBg() {
            if (this.options.asBG) {
                const particlesBgWrap = $('<div class="dt-particles-bg-wrap dt-overlay pointer-events-none"></div>');
                const elementContainer = this.$element.parent('.ld-particles-container');
                let parentSection = this.$element.parents('.vc_row').last();
                if (liquidIsElementor) {
                    parentSection = this.$element.parents('.elementor-section').last();
                    if (!parentSection.length) {
                        parentSection = this.$element.parent('.e-container');
                    }
                    if (!parentSection.length) {
                        parentSection = this.$element.closest('.e-con');
                    }
                }
                const sectionContainerElement = liquidIsElementor ? parentSection.children('.elementor-container') : parentSection.children('.ld-container');
                const $stickyWrap = parentSection.children('.dt-sticky-bg-wrap');
                particlesBgWrap.append(elementContainer);
                if ($stickyWrap.length) {
                    particlesBgWrap.appendTo($stickyWrap);
                } else if (parentSection.hasClass('pp-section')) {
                    particlesBgWrap.prependTo(parentSection);
                } else {
                    if (sectionContainerElement.length) {
                        particlesBgWrap.insertBefore(sectionContainerElement);
                    } else {
                        particlesBgWrap.prependTo(parentSection);
                    }
                }
            }
        }
    }

    $.fn[pluginName] = function (options) {
        return this.each(function () {
            const pluginOptions = {
                ...$(this).data('particles-options'),
                ...options
            };
            if (!$.data(this, "plugin_" + pluginName)) {
                $.data(this, "plugin_" + pluginName, new Plugin(this, pluginOptions));
            }
        });
    };
})(jQuery);
jQuery(document).ready(function ($) {
    $('[data-particles=true]').filter((i, element) => {
        const $element = $(element);
        const $fullpageSection = $element.closest('.vc_row.pp-section');
        return !$fullpageSection.length;
    }).liquidParticles();
});

//******************************* liquidSplitText *******************************
/*(function ($) {
    'use strict';

    const pluginName = 'liquidSplitText';
    let defaults = {
        type: "words",
        forceApply: false
    };

    class Plugin {
        constructor(element, options) {
            this._defaults = defaults;
            this._name = pluginName;
            this.options = {
                ...defaults,
                ...options
            };
            this.splittedTextList = {
                lines: [],
                words: [],
                chars: []
            };
            this.splitTextInstance = null;
            this.isRTL = $('html').attr('dir') === 'rtl';
            this.element = element;
            this.$element = $(element);
            this.prevWindowWidth = window.innerWidth;
            this.fontInfo = {};
            this.splitDonePormise = new Promise(resolve => {
                this.$element.on('lqdsplittext', resolve.bind(this, this));
            });
            if (!this.options.forceApply) {
                new IntersectionObserver(([entry], observer) => {
                    if (entry.isIntersecting) {
                        observer.disconnect();
                        this.init();
                    }
                }, {
                    rootMargin: '20%'
                }).observe(this.element);
            } else {
                this.init();
            }
        }

        async init() {
            await this._measure();
            await this._onFontsLoad();
            this._windowResize();
        }

        _measure() {
            return fastdomPromised.measure(() => {
                const styles = getComputedStyle(this.element);
                this.fontInfo.elementFontFamily = styles.fontFamily.replace(/"/g, '').replace(/'/g, '').split(',')[0];
                this.fontInfo.elementFontWeight = styles.fontWeight;
                this.fontInfo.elementFontStyle = styles.fontStyle;
                this.fontInfo.fontFamilySlug = window.liquidSlugify(this.fontInfo.elementFontFamily);
            });
        }

        _onFontsLoad() {
            return fastdomPromised.measure(() => {
                if (window.liquidCheckedFonts.find(ff => ff === this.fontInfo.fontFamilySlug)) {
                    return this._doSplit();
                }
                const font = new FontFaceObserver(this.fontInfo.elementFontFamily, {
                    weight: this.fontInfo.elementFontWeight,
                    style: this.fontInfo.elementFontStyle
                });
                return font.load().finally(() => {
                    window.liquidCheckedFonts.push(this.fontInfo.fontFamilySlug);
                    this._doSplit();
                });
            });
        }

        getSplitTypeArray() {
            const {
                type
            } = this.options;
            const splitTypeArray = type.split(',').map(item => item.replace(' ', ''));
            if (!this.isRTL) {
                return splitTypeArray;
            } else {
                return splitTypeArray.filter(type => type !== 'chars');
            }
        }

        async _doSplit() {
            await this._split();
            await this._unitsOp();
            await this._onSplittingDone();
        }

        _split() {
            const splitType = this.getSplitTypeArray();
            const fancyHeadingInner = this.element.classList.contains('ld-fh-txt') && this.element.querySelector('.ld-fh-txt-inner') != null;
            const el = fancyHeadingInner ? this.element.querySelector('.ld-fh-txt-inner') : this.element;
            let splittedText;
            return fastdomPromised.mutate(() => {
                splittedText = new SplitText(el, {
                    type: splitType,
                    charsClass: 'split-unit dt-chars',
                    linesClass: 'split-unit dt-lines',
                    wordsClass: 'split-unit dt-words'
                });
                splitType.forEach(type => {
                    splittedText[type].forEach(element => {
                        this.splittedTextList[type].push(element);
                    });
                });
                this.element.classList.add('split-text-applied');
                this.splitTextInstance = splittedText;
            });
        }

        _unitsOp() {
            return fastdomPromised.mutate(() => {
                for (const [splitType, splittedTextArray] of Object.entries(this.splittedTextList)) {
                    if (splittedTextArray && splittedTextArray.length > 0) {
                        splittedTextArray.forEach((splitElement, i) => {
                            splitElement.style.setProperty(`--${splitType}-index`, i);
                            splitElement.style.setProperty(`--${splitType}-last-index`, splittedTextArray.length - 1 - i);
                            $(splitElement).wrapInner(`<span class="split-inner" />`);
                        });
                    }
                    ;
                }
                ;
            });
        }

        _onSplittingDone() {
            return fastdomPromised.mutate(() => {
                this.element.dispatchEvent(new CustomEvent('lqdsplittext'));
            });
        }

        _windowResize() {
            $(window).on('resize.lqdSplitText', this._onWindowResize.bind(this));
        }

        _onWindowResize() {
            if (this.prevWindowWidth === window.innerWidth) return;
            if (this.splitTextInstance) {
                this.splitTextInstance.revert();
                this.element.classList.remove('split-text-applied');
            }
            this._onAfterWindowResize();
            this.prevWindowWidth = window.innerWidth;
        }

        _onAfterWindowResize() {
            this._doSplit();
            this._onSplittingDone();
            this.$element.find('.split-unit').addClass('dt-unit-animation-done');
        }

        destroy() {
            $(window).off('resize.lqdSplitText');
        }
    }

    $.fn[pluginName] = function (options) {
        return this.each(function () {
            const pluginOptions = {
                ...$(this).data('split-options'),
                ...options
            };
            if (!$.data(this, "plugin_" + pluginName)) {
                $.data(this, "plugin_" + pluginName, new Plugin(this, pluginOptions));
            }
        });
    };
})(jQuery);
jQuery(document).ready(function ($) {
    const $elements = $('[data-split-text]').filter((i, el) => {
        const $el = $(el);
        const isCustomAnimation = el.hasAttribute('data-custom-animations');
        const hasCustomAnimationParent = $el.closest('[data-custom-animations]').length;
        const hasAccordionParent = $el.closest('.accordion-content').length;
        const hasTabParent = $el.closest('.dt-tabs-pane').length;
        const webglSlideshowParent = $el.closest('[data-dt-webgl-slideshow]').length;
        return !isCustomAnimation && !hasCustomAnimationParent && !hasAccordionParent && !hasTabParent && !webglSlideshowParent;
    });
    $elements.liquidSplitText();
});*/

//******************************* liquidTextRotator *******************************
(function ($) {
    'use strict';

    const pluginName = 'liquidTextRotator';
    let defaults = {
        delay: 2,
        duration: 0.8,
        easing: 'power4.inOut',
        animationType: 'slide',
        marquee: false
    };

    class Plugin {
        constructor(element, options) {
            this.element = element;
            this.$element = $(element);
            this.options = $.extend({}, defaults, options);
            this._defaults = defaults;
            this._name = pluginName;
            this.activeKeywordIndex = 0;
            this.nextKeywordIndex = 1;
            this.isFirstItterate = true;
            this.basicAnimationTimeline = null;
            this.basicAnimationsResetTimeout = null;
            this.$keywordsContainer = null;
            this.keywordsContainer = null;
            this.$keywords = null;
            this.keywordsLength = 0;
            this.keywordsDimensions = [];
            this.slideInTimeout = null;
            this.slideOutTimeout = null;
            this.prevWindowWidth = window.innerWidth;
            this.build();
        }

        async init() {
            await this._measure();
            await this._onFontsLoad();
        }

        _measure() {
            return fastdomPromised.measure(() => {
                const styles = getComputedStyle(this.element);
                this.fontInfo.elementFontFamily = styles.fontFamily.replace(/"/g, '').replace(/'/g, '').split(',')[0];
                this.fontInfo.elementFontWeight = styles.fontWeight;
                this.fontInfo.elementFontStyle = styles.fontStyle;
                this.fontInfo.fontFamilySlug = window.liquidSlugify(this.fontInfo.elementFontFamily);
            });
        }

        _onFontsLoad() {
            return fastdomPromised.measure(() => {
                if (window.liquidCheckedFonts.find(ff => ff === this.fontInfo.fontFamilySlug)) {
                    return this.build();
                }
                const font = new FontFaceObserver(this.fontInfo.elementFontFamily, {
                    weight: this.fontInfo.elementFontWeight,
                    style: this.fontInfo.elementFontStyle
                });
                font.load().finally(() => {
                    window.liquidCheckedFonts.push(this.fontInfo.fontFamilySlug);
                    this.build();
                });
            });
        }

        build() {
            const promises = [];
            const $customAnimationParent = this.$element.closest('[data-custom-animations]');
            const $customAnimationChild = this.$element.children('[data-custom-animations]');
            const $splitTextChild = this.$element.children('[data-split-text]');
            if (this.element.hasAttribute('data-split-text')) {
                const data = this.$element.data('plugin_liquidSplitText');
                data && promises.push(data.splitDonePormise);
            }
            if ($splitTextChild.length) {
                const data = $splitTextChild.data('plugin_liquidSplitText');
                data && promises.push(data.splitDonePormise);
            }
            if ($customAnimationParent.length) {
                const data = $customAnimationParent.data('plugin_liquidCustomAnimations');
                data && promises.push(data.animationsDonePromise);
            }
            if ($customAnimationChild.length) {
                const data = $customAnimationChild.data('plugin_liquidCustomAnimations');
                data && promises.push(data.animationsDonePromise);
            }
            if (this.element.hasAttribute('data-custom-animations')) {
                const data = this.$element.data('plugin_liquidCustomAnimations');
                data && promises.push(data.animationsDonePromise);
            }
            if (promises.length) {
                Promise.all(promises).finally(() => {
                    this.init();
                });
            } else {
                this.init();
            }
        }

        async init() {
            this._handleWindowResize = liquidDebounce(this._handleWindowResize.bind(this), 350);
            this.$keywordsContainer = $('.txt-rotate-keywords', this.element);
            if (!this.$keywordsContainer.length) {
                return console.warn('Could not find keywords container');
            }
            ;
            this.keywordsContainer = this.$keywordsContainer[0];
            this.keywordsInner = this.keywordsContainer.querySelector('.txt-rotate-keywords-inner');
            this.$keywords = $('.txt-rotate-keyword', this.$keywordsContainer);
            this.$keywords.attr('class', 'txt-rotate-keyword').eq(0).addClass('active');
            this.keywordsLength = this.$keywords.length - 1;
            this.keywordsDimensions = await this.getKeywordsDimensions();
            this.setContainerWidth(0);
            this.initAnimations();
            this._windowResize();
            this.$element.addClass('text-rotator-activated');
        }

        async getKeywordsDimensions() {
            const promises = [];
            this.$keywords.each((i, keyword) => {
                const promise = new Promise(resolve => {
                    new IntersectionObserver(([entry], observer) => {
                        observer.disconnect();
                        const {
                            boundingClientRect: {
                                width,
                                height
                            }
                        } = entry;
                        resolve({
                            width,
                            height
                        });
                    }).observe(keyword);
                });
                promises.push(promise);
            });
            const widths = await Promise.all(promises);
            return widths;
        }

        updateActiveIndex() {
            this.activeKeywordIndex = this.activeKeywordIndex + 1 > this.keywordsLength ? 0 : this.activeKeywordIndex + 1;
        }

        updateNextIndex() {
            this.nextKeywordIndex = this.nextKeywordIndex + 1 > this.keywordsLength ? 0 : this.nextKeywordIndex + 1;
        }

        setActiveClass() {
            this.$keywords.removeClass('active');
            this.$keywords.eq(this.activeKeywordIndex).addClass('active');
        }

        setNextClass() {
            this.$keywords.removeClass('is-next');
            this.$keywords.eq(this.nextKeywordIndex).addClass('is-next');
        }

        setContainerWidth(index) {
            const keywordContainer = this.$keywordsContainer[0];
            if (this.options.animationType === 'list') {
                return keywordContainer.style.width = `${Math.max(...this.keywordsDimensions.map(dim => parseInt(dim.width, 10)))}px`;
            }
            keywordContainer.style.width = `${this.keywordsDimensions[index].width}px`;
        }

        slideInNextKeyword() {
            const $nextKeyword = this.$keywords.eq(this.nextKeywordIndex);
            const delay = this.isFirstItterate ? this.options.delay / 2 : this.options.delay;
            this.slideInTimeout = setTimeout(() => {
                this.setContainerWidth(this.nextKeywordIndex);
                $nextKeyword.removeClass('dt-keyword-slide-out').addClass('dt-keyword-slide-in');
                this.isFirstItterate = false;
                this.updateNextIndex();
                this.setNextClass();
                this.slideOutAciveKeyword();
                clearTimeout(this.slideInTimeout);
            }, delay * 1000);
        }

        slideOutAciveKeyword() {
            const $activeKeyword = this.$keywords.eq(this.activeKeywordIndex);
            const delay = this.isFirstItterate ? this.options.delay / 2 : this.options.delay;
            $activeKeyword.removeClass('dt-keyword-slide-in').addClass('dt-keyword-slide-out');
            this.updateActiveIndex();
            this.setActiveClass();
            this.slideOutTimeout = setTimeout(() => {
                this.slideInNextKeyword();
                clearTimeout(this.slideOutTimeout);
            }, delay * 1000);
        }

        buildBaiscAnimation() {
            this.$element.addClass('txt-rotator-basic');
            this.basicAnimationTimeline = gsap.timeline({
                easing: 'power2.inOut',
                onStart: () => {
                    this.isFirstItterate = false;
                    if (this.basicAnimationsResetTimeout) {
                        clearTimeout(this.basicAnimationsResetTimeout);
                    }
                    this.setContainerWidth(this.nextKeywordIndex);
                },
                onComplete: () => {
                    this.updateActiveIndex();
                    this.updateNextIndex();
                    this.setActiveClass();
                    this.setNextClass();
                    this.basicAnimationsResetTimeout = setTimeout(() => this.basicAnimationTimeline && this.basicAnimationTimeline.restart(), this.options.delay * 1000);
                }
            });
            this.$keywords.each((i, keyword) => {
                this.basicAnimationTimeline.to(keyword, {
                    duration: 0.125,
                    opacity: 1,
                    onStart: () => {
                        const $keyword = $(keyword);
                        this.$keywords.not($keyword).removeClass('active');
                        $keyword.addClass('active');
                    }
                });
            });
        }

        buildListAnimation() {
            const duration = 2;
            const visibleWords = parseInt(getComputedStyle(this.keywordsContainer).getPropertyValue('--visible-words'), 10);
            const totalHeight = this.keywordsDimensions.map(dim => dim.height).reduce((prevVal, newVal) => prevVal + newVal, 0);
            const listHeight = this.keywordsDimensions.slice(0, visibleWords).map(dim => dim.height).reduce((prevVal, newVal) => prevVal + newVal, 0);
            const totalKeywords = this.$keywords.length;
            const timer = gsap.delayedCall(this.options.delay, animateTo.bind(this));
            let currentKeyword = 1;
            let nextKeyword = currentKeyword + 1;
            let offset = 0;
            let wrapping = false;
            const mainTimeline = gsap.timeline({
                defaults: {
                    repeat: -1,
                    duration,
                    ease: 'none'
                },
                paused: true
            });
            this.keywordsInnerClone = this.keywordsInner.cloneNode(true);
            this.keywordsInnerClone.classList.add('txt-rotate-keywords-inner-clone', 'dt-overlay', 'flex-column');
            this.keywordsContainer.append(this.keywordsInnerClone);
            this.keywordsContainer.style.height = `${listHeight}px`;
            this.keywordsContainer.style.overflow = `hidden`;
            this.$keywords.add($(this.keywordsInnerClone).children()).each((i, keyword) => {
                i = i % totalKeywords;
                const keywordHeight = this.keywordsDimensions[i].height;
                const wrap = gsap.utils.wrap(keywordHeight * -1, totalHeight - keywordHeight);
                gsap.set(keyword, {
                    position: 'absolute',
                    y: offset
                });
                mainTimeline.to(keyword, {
                    y: `-=${totalHeight}`,
                    modifiers: {
                        y: gsap.utils.unitize(wrap)
                    }
                }, 0).add(`keyword-${i + 1}`, gsap.utils.mapRange(0, totalKeywords, 0, duration)(i));
                offset += keywordHeight;
            });
            const slideKeywordsInner = () => {
                gsap.set([this.keywordsInner, this.keywordsInnerClone], {
                    '--current-keyword-height': `${this.keywordsDimensions[currentKeyword - 1].height / 2 * -1}px`
                });
            };
            slideKeywordsInner();
            const scrubTimeline = (from, to) => {
                if (wrapping) {
                    return new gsap.timeline().add(mainTimeline.tweenFromTo(from, duration, {
                        duration: this.options.duration,
                        ease: this.options.easing
                    })).add(mainTimeline.tweenFromTo(0, to, {
                        duration: this.options.duration,
                        ease: this.options.easing,
                        immediateRender: false
                    }));
                }
                return mainTimeline.tweenFromTo(from, to, {
                    duration: this.options.duration,
                    ease: this.options.easing
                });
            };

            function animateTo() {
                timer && timer.restart(true);
                currentKeyword === totalKeywords ? wrapping = true : wrapping = false;
                if (!wrapping) {
                    scrubTimeline(`keyword-${currentKeyword}`, `keyword-${nextKeyword}`);
                } else {
                    scrubTimeline(`keyword-${totalKeywords}`, `keyword-${1}`);
                }
                slideKeywordsInner();
                currentKeyword = currentKeyword >= totalKeywords ? 1 : currentKeyword + 1;
                nextKeyword = currentKeyword === totalKeywords ? 1 : currentKeyword + 1;
            }
            ;
            animateTo();
        }

        initAnimations() {
            const {
                animationType
            } = this.options;
            switch (animationType) {
                case 'basic':
                    this.buildBaiscAnimation();
                    break;
                case 'list':
                    this.buildListAnimation();
                    break;
                default:
                    this.slideInNextKeyword();
            }
        }

        _windowResize() {
            $(window).on('resize.lqdTextRotator', this._handleWindowResize.bind(this));
        }

        _handleWindowResize() {
            if (this.prevWindowWidth === window.innerWidth) return;
            gsap.killTweensOf(this.$keywordsContainer[0]);
            this.keywordsInner && gsap.killTweensOf(this.keywordsInner);
            this.$keywords.each((i, keyword) => {
                gsap.killTweensOf(keyword);
            });
            if (this.keywordsInnerClone) {
                gsap.killTweensOf(this.keywordsInnerClone);
                $(this.keywordsInnerClone).children().each((i, keyword) => {
                    gsap.killTweensOf(keyword);
                });
            }
            this.destroy();
            this._onWindowResize();
            this.prevWindowWidth = window.innerWidth;
        }

        _onWindowResize() {
            this.activeKeywordIndex = 0;
            this.nextKeywordIndex = 1;
            this.isFirstItterate = true;
            this.basicAnimationTimeline = null;
            this.basicAnimationsResetTimeout = null;
            this.slideInTimeout && clearTimeout(this.slideInTimeout);
            this.slideOutTimeout && clearTimeout(this.slideOutTimeout);
            this.build();
        }

        destroy() {
            $(window).off('resize.lqdTextRotator');
            this.keywordsInnerClone && this.keywordsInnerClone.remove();
        }
    }

    $.fn[pluginName] = function (options) {
        return this.each(function () {
            const pluginOptions = {
                ...$(this).data('text-rotator-options'),
                ...options
            };
            if (!$.data(this, "plugin_" + pluginName)) {
                $.data(this, "plugin_" + pluginName, new Plugin(this, pluginOptions));
            }
        });
    };
})(jQuery);
jQuery(document).ready(function ($) {
    $('[data-text-rotator]').liquidTextRotator();
});

//******************************* liquidTransitionDelay *******************************
(function ($) {
    'use strict';

    const pluginName = 'liquidTransitionDelay';
    let defaults = {
        elements: null,
        startDelay: 0,
        delayBetween: 250,
        random: false,
        reverse: false,
        delayType: 'transition'
    };

    class Plugin {
        constructor(element, options) {
            this.element = element;
            this.$element = $(element);
            this.options = $.extend({}, defaults, options);
            this._defaults = defaults;
            this._name = pluginName;
            const splitTextEls = this.$element.find('[data-split-text]').get();
            const promises = [];
            if (this.element.hasAttribute('data-split-text')) {
                splitTextEls.push(this.element);
            }
            splitTextEls.forEach(el => {
                const elData = $(el).data('plugin_liquidSplitText');
                if (elData) {
                    promises.push(elData.splitDonePormise);
                }
            });
            if (promises.length) {
                Promise.all(promises).then(this.init.bind(this));
            } else {
                this.init();
            }
        }

        init() {
            this.addDelays();
        }

        addDelays() {
            const {
                elements,
                delayBetween,
                startDelay,
                delayType,
                reverse
            } = this.options;
            if (elements) {
                const $elements = !reverse ? $(elements, this.element) : $(elements, this.element).get().reverse();
                $.each($elements, (i, element) => {
                    const delay = i * delayBetween + startDelay;
                    $(element).css({
                        [`-webkit-${delayType}-delay`]: `${delay}ms`,
                        [`${delayType}-delay`]: `${delay}ms`
                    });
                });
            }
        }
    }

    $.fn[pluginName] = function (options) {
        return this.each(function () {
            const pluginOptions = $(this).data('delay-options') || options;
            if (!$.data(this, "plugin_" + pluginName)) {
                $.data(this, "plugin_" + pluginName, new Plugin(this, pluginOptions));
            }
        });
    };
})(jQuery);
jQuery(document).ready(function ($) {
    $('[data-transition-delay=true]').liquidTransitionDelay();
});