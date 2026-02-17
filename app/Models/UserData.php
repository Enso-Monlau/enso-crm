<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class UserData extends Model
{

    use HasFactory, SoftDeletes;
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
        'health_card',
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

    protected $casts = [
        'birthdate' => 'date',
    ];

    public $timestamps = true;

    public function user()
    {
        return $this->belongsTo(User::class, 'user_id', 'id');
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
