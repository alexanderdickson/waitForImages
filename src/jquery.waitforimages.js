;(function (factory) {
    if (typeof define === 'function' && define.amd) {
        // AMD. Register as an anonymous module.
        define(['jquery', './waitforimages'], factory);
    } else if (typeof exports === 'object') {
        // CommonJS / nodejs module
        module.exports = factory(require('jquery'), require('./waitforimages'));
    } else {
        // Browser globals
        factory(jQuery, waitForImages);
    }
}(function ($, waitForImages) {
    // CSS properties and element attributes which contain references to
    // images. These can be reassigned to change what is looked at.
    $.waitForImages = {
        hasImageProperties: waitForImages.hasImageProperties.slice(),
        hasImageAttributes: waitForImages.hasImageAttributes.slice()
    };

    // Custom selector to find all `img` elements with a valid `src` attribute.
    $.expr.pseudos['has-src'] = function (obj) {
        // Ensure we are dealing with an `img` element with a valid
        // `src` attribute.
        return $(obj).is('img[src][src!=""]');
    };

    // Custom selector to find images which are not already cached by the
    // browser.
    $.expr.pseudos.uncached = function (obj) {
        // Ensure we are dealing with an `img` element with a valid
        // `src` attribute.
        if (!$(obj).is(':has-src')) {
            return false;
        }

        return !obj.complete;
    };

    $.fn.waitForImages = function () {

        var deferred = $.Deferred();
        var originalCollection = this;

        var finishedCallback;
        var eachCallback;
        var waitForAll;

        // Handle options object (if passed).
        if ($.isPlainObject(arguments[0])) {

            waitForAll = arguments[0].waitForAll;
            eachCallback = arguments[0].each;
            finishedCallback = arguments[0].finished;

        } else {

            // Handle if using deferred object and only one param was passed in.
            if (arguments.length === 1 && typeof arguments[0] === 'boolean') {
                waitForAll = arguments[0];
            } else {
                finishedCallback = arguments[0];
                eachCallback = arguments[1];
                waitForAll = arguments[2];
            }

        }

        // Handle missing callbacks.
        finishedCallback = finishedCallback || $.noop;
        eachCallback = eachCallback || $.noop;

        // Ensure callbacks are functions.
        if (typeof finishedCallback !== 'function' ||
            typeof eachCallback !== 'function') {
            throw new TypeError('An invalid callback was supplied.');
        }

        waitForImages(this.get(), {
            waitForAll: waitForAll,
            hasImageProperties: $.waitForImages.hasImageProperties || [],
            hasImageAttributes: $.waitForImages.hasImageAttributes || [],
            each: function () {
                eachCallback.apply(this, arguments);
                deferred.notifyWith(this, arguments);
            },
            finished: function (count) {
                // With no images to wait for, the callbacks have always
                // received the whole collection rather than its first element.
                var context = count === 0 ?
                    originalCollection : originalCollection[0];

                finishedCallback.call(context);
                deferred.resolveWith(context);
            }
        });

        return deferred.promise();

    };
}));
