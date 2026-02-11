<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class UserData extends Model
{
    protected $table = 'users_data';

    protected $fillable = [
        'name',
        'last_name_1',
        'last_name_2',
        'birthdate',
        'dni',
        'address',
        'postal_code',
        'social_security',
        'healt_card',
        'phone_number',
        'user_id',
        'city_id',
        'document_type_id',
        'identification',
        'lat',
        'lon',
        'social_security_path',
        'passport',
        'nie',
    ];

    public $timestamps = true;

    public function user()
    {
        //
    }

    public function city()
    {
        return $this->belongsTo(City::class, 'city_id', 'id');
    }

    public function documentType()
    {
        return $this->belongsTo(DocumentType::class, 'document_type_id', 'id');
    }

}
