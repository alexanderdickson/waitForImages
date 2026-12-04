var $ = require('jquery');
var mockImageLoading = require('./helpers/mock-image-loading');

require('../src/jquery.waitforimages');

var IMG_ELEMENTS = 1;
var DIV_ELEMENTS = 1;
var ATTR_ELEMENTS = 1;
var IMG_SRCSET_ELEMENTS = 1;

// Everything `waitForAll` should find in the first container: the elements
// above, plus the container's own background image.
var ALL_IMAGES =
    IMG_ELEMENTS + DIV_ELEMENTS + ATTR_ELEMENTS + IMG_SRCSET_ELEMENTS + 1;

// The second container has one `img` and its own background image.
var ALL_IMAGES_IN_BOTH = ALL_IMAGES + 2;

var imageCount = 0;
var getImageUrl = function () {
    return 'http://example.test/image-' + (imageCount++) + '.png';
};

var images;
var fixture;
var container;
var container2;
var combinedContainers;

var buildContainer = function () {
    var i;

    container = $('<div />').appendTo(fixture);

    for (i = 0; i < IMG_ELEMENTS; i++) {
        $('<img />', {
            src: getImageUrl(),
            alt: ''
        }).appendTo(container);
    }

    for (i = 0; i < DIV_ELEMENTS; i++) {
        $('<div />', {
            css: {
                backgroundImage: 'url(' + getImageUrl() + ')'
            }
        }).appendTo(container);
    }

    for (i = 0; i < ATTR_ELEMENTS; i++) {
        $('<div />', {
            srcset: getImageUrl() + ' 2x'
        }).appendTo(container);
    }

    for (i = 0; i < IMG_SRCSET_ELEMENTS; i++) {
        $('<img />', {
            srcset: getImageUrl() + ' 2x'
        }).appendTo(container);
    }

    container.css('backgroundImage', 'url(' + getImageUrl() + ')');
};

var buildSecondContainer = function () {
    container2 = $('<div />').appendTo(fixture);
    container2.css('backgroundImage', 'url(' + getImageUrl() + ')');
    $('<img />', {
        src: getImageUrl(),
        alt: ''
    }).appendTo(container2);
    combinedContainers = container.add(container2);
};

beforeEach(function () {
    images = mockImageLoading.install();
    fixture = $('<div id="fixture" />').appendTo(document.body);
    buildContainer();
});

afterEach(function () {
    fixture.remove();
    images.restore();
});

describe('Argument checking', function () {

    test('finished callback must be a function when passed as an argument', function () {
        expect(function () {
            container.waitForImages('string');
        }).toThrow(TypeError);
    });

    test('each callback must be a function when passed as an argument', function () {
        expect(function () {
            container.waitForImages($.noop, 'string');
        }).toThrow(TypeError);
    });

    test('finished callback must be a function when passed in an object', function () {
        expect(function () {
            container.waitForImages({
                finished: 'string'
            });
        }).toThrow(TypeError);
    });

    test('each callback must be a function when passed in an object', function () {
        expect(function () {
            container.waitForImages({
                each: 'string'
            });
        }).toThrow(TypeError);
    });

});

describe('Img elements', function () {

    test('finished callback', function (done) {
        expect.assertions(1);

        container.waitForImages(function () {
            expect(this).toBe(container[0]);
            done();
        });
    });

    test('finished promise', function (done) {
        expect.assertions(1);

        container.waitForImages().done(function () {
            expect(this).toBe(container[0]);
            done();
        });
    });

    test('each callback', function (done) {
        expect.assertions(3 * IMG_ELEMENTS + 1);

        var each = jest.fn(function (loaded, count, success) {
            expect($(this).is('img')).toBe(true);
            expect(loaded).toBeLessThanOrEqual(count);
            expect(typeof success).toBe('boolean');
        });

        container.waitForImages(function () {
            expect(each).toHaveBeenCalledTimes(IMG_ELEMENTS);
            done();
        }, each);
    });

    test('each promise', function (done) {
        expect.assertions(3 * IMG_ELEMENTS + 1);

        var each = jest.fn(function (loaded, count, success) {
            expect($(this).is('img')).toBe(true);
            expect(loaded).toBeLessThanOrEqual(count);
            expect(typeof success).toBe('boolean');
        });

        container.waitForImages().progress(each).done(function () {
            expect(each).toHaveBeenCalledTimes(IMG_ELEMENTS);
            done();
        });
    });

    test('finishes straight away when there are no images', function () {
        var empty = $('<div />').appendTo(fixture);
        var finished = jest.fn();

        var promise = empty.waitForImages(finished);

        expect(finished).toHaveBeenCalledTimes(1);
        expect(promise.state()).toBe('resolved');
    });

    test('reports whether each image loaded or failed', function (done) {
        expect.assertions(1);

        var results = [];
        var mixed = $('<div />').appendTo(fixture);
        $('<img />', { src: 'http://example.test/ok.png' }).appendTo(mixed);
        $('<img />', { src: 'http://example.test/broken.png' }).appendTo(mixed);

        mixed.waitForImages(function () {
            expect(results).toEqual([true, false]);
            done();
        }, function (loaded, count, success) {
            results.push(success);
        });
    });

});

describe('Img elements, elements with CSS backgrounds & elements with attributes', function () {

    test('finished callback', function (done) {
        expect.assertions(1);

        container.waitForImages(function () {
            expect(this).toBe(container[0]);
            done();
        }, $.noop, true);
    });

    test('finished promise', function (done) {
        expect.assertions(1);

        container.waitForImages(true).done(function () {
            expect(this).toBe(container[0]);
            done();
        });
    });

    test('each callback', function (done) {
        expect.assertions(3 * ALL_IMAGES + 2);

        var containerChecked = false;
        var each = jest.fn(function (loaded, count, success) {
            if (this === container[0]) {
                containerChecked = true;
            }

            expect($(this).filter('*').length).toBe(1);
            expect(loaded).toBeLessThanOrEqual(count);
            expect(typeof success).toBe('boolean');
        });

        container.waitForImages(function () {
            expect(each).toHaveBeenCalledTimes(ALL_IMAGES);
            expect(containerChecked).toBe(true);
            done();
        }, each, true);
    });

    test('each promise', function (done) {
        expect.assertions(3 * ALL_IMAGES + 2);

        var containerChecked = false;
        var each = jest.fn(function (loaded, count, success) {
            if (this === container[0]) {
                containerChecked = true;
            }

            expect($(this).filter('*').length).toBe(1);
            expect(loaded).toBeLessThanOrEqual(count);
            expect(typeof success).toBe('boolean');
        });

        container.waitForImages(true).progress(each).done(function () {
            expect(each).toHaveBeenCalledTimes(ALL_IMAGES);
            expect(containerChecked).toBe(true);
            done();
        });
    });

});

describe('Two parent containers', function () {

    beforeEach(function () {
        buildSecondContainer();
    });

    test('finished callback gets called after all each callbacks', function (done) {
        expect.assertions(ALL_IMAGES_IN_BOTH + 2);

        var finishCalled = false;
        var each = jest.fn(function () {
            expect(finishCalled).toBe(false);
        });

        combinedContainers.waitForImages(function () {
            finishCalled = true;
            expect(each).toHaveBeenCalledTimes(ALL_IMAGES_IN_BOTH);
            // Give a late each callback the chance to fail the test.
            setTimeout(function () {
                expect(each).toHaveBeenCalledTimes(ALL_IMAGES_IN_BOTH);
                done();
            }, 10);
        }, each, true);
    });

    test('finished promise gets resolved after all each promises', function (done) {
        expect.assertions(2 * ALL_IMAGES_IN_BOTH + 2);

        var finishCalled = false;
        var each = jest.fn(function (loaded, count) {
            expect(finishCalled).toBe(false);
            expect(loaded).toBeLessThanOrEqual(count);
        });

        combinedContainers.waitForImages(true).progress(each).done(function () {
            finishCalled = true;
            expect(each).toHaveBeenCalledTimes(ALL_IMAGES_IN_BOTH);
            setTimeout(function () {
                expect(each).toHaveBeenCalledTimes(ALL_IMAGES_IN_BOTH);
                done();
            }, 10);
        });
    });

});

describe('Custom selectors', function () {

    test(':has-src matches only images with a non-empty src', function () {
        var holder = $('<div />').appendTo(fixture);
        var withSrc = $('<img />', { src: 'http://example.test/a.png' }).appendTo(holder);
        $('<img />').appendTo(holder);
        $('<img src="" />').appendTo(holder);

        expect(holder.find('img:has-src').get()).toEqual([withSrc[0]]);
    });

    test(':uncached matches images that have not finished loading', function () {
        var holder = $('<div />').appendTo(fixture);
        var loading = $('<img />', { src: 'http://example.test/a.png' }).appendTo(holder);
        var loaded = $('<img />', { src: 'http://example.test/b.png' }).appendTo(holder);
        $('<img />').appendTo(holder);

        Object.defineProperty(loading[0], 'complete', { value: false });
        Object.defineProperty(loaded[0], 'complete', { value: true });

        expect(holder.find('img:uncached').get()).toEqual([loading[0]]);
    });

});
