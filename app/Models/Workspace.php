<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Workspace extends Model
{
    use HasFactory, SoftDeletes;

    public const ROLE_OWNER = 'owner';
    public const ROLE_ADMIN = 'admin';
    public const ROLE_MEMBER = 'member';
    public const ROLE_VIEWER = 'viewer';

    protected $fillable = [
        'name',
        'slug',
        'description',
        'owner_id',
        'color',
        'archived_at',
    ];

    protected function casts(): array
    {
        return [
            'archived_at' => 'datetime',
        ];
    }

    public function owner(): BelongsTo
    {
        return $this->belongsTo(User::class, 'owner_id');
    }

    public function members(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'workspace_members')
            ->withPivot(['role', 'joined_at'])
            ->withTimestamps();
    }

    public function boards(): HasMany
    {
        return $this->hasMany(Board::class);
    }

    public function labels(): HasMany
    {
        return $this->hasMany(Label::class);
    }

    public function activities(): HasMany
    {
        return $this->hasMany(Activity::class);
    }

    public function automations(): HasMany
    {
        return $this->hasMany(Automation::class);
    }

    public function getUserRole(User $user): ?string
    {
        if ((int) $this->owner_id === (int) $user->id) {
            return self::ROLE_OWNER;
        }

        $member = $this->members()->where('users.id', $user->id)->first();

        return $member?->pivot?->role;
    }

    public function hasMember(User $user): bool
    {
        return $this->getUserRole($user) !== null;
    }

    public function userCanEdit(User $user): bool
    {
        return in_array($this->getUserRole($user), [
            self::ROLE_OWNER,
            self::ROLE_ADMIN,
            self::ROLE_MEMBER,
        ], true);
    }

    public function userIsAdmin(User $user): bool
    {
        return in_array($this->getUserRole($user), [
            self::ROLE_OWNER,
            self::ROLE_ADMIN,
        ], true);
    }
}
