/** @odoo-module */


$(document).ready(function () {


    var element = $(".js-go-to");

    element.hide('500');
    $('#wrapwrap').on("scroll", function () {
        var topPos = $(this).scrollTop();
        if (topPos > 100) {
            element.show('500');

        } else {
            element.hide('500');
        }

    });

    element.on('click', function () {
        $('html, body').animate({
            scrollTop: 0
        }, 800);
        return false;
    });


    $('.counter').each(function () {
        $(this).prop('Counter', 0).animate({
            Counter: $(this).text()
        }, {
            duration: 4000,
            easing: 'swing',
            step: function (now) {
                $(this).text(Math.ceil(now));
            }
        });
    });


});

