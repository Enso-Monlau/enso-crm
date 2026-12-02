<?php

test('los invitados son redirigidos al login', function () {
    $this->get('/')->assertRedirect('/login');
});
