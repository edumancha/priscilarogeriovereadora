<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Vote extends Model
{
    protected $fillable = ['item_type', 'item_id', 'vote', 'voter_hash', 'ip_hash'];
}
