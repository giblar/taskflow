<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Card extends Model
{
    use HasFactory, SoftDeletes;

    public const PRIORITIES = ['low', 'medium', 'high', 'urgent'];
    public const STATUSES = ['backlog', 'todo', 'in_progress', 'in_review', 'done'];

    protected $fillable = [
        'board_id',
        'list_id',
        'created_by',
        'title',
        'description',
        'priority',
        'status',
        'position',
        'start_date',
        'due_date',
        'completed_at',
        'is_overdue',
        'is_archived',
    ];

    protected function casts(): array
    {
        return [
            'position' => 'integer',
            'start_date' => 'date:Y-m-d',
            'due_date' => 'datetime',
            'completed_at' => 'datetime',
            'is_overdue' => 'boolean',
            'is_archived' => 'boolean',
        ];
    }

    public function board(): BelongsTo
    {
        return $this->belongsTo(Board::class);
    }

    public function list(): BelongsTo
    {
        return $this->belongsTo(BoardList::class, 'list_id');
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function assignees(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'card_members')
            ->withTimestamps();
    }

    public function labels(): BelongsToMany
    {
        return $this->belongsToMany(Label::class, 'card_labels')
            ->withTimestamps();
    }

    public function checklists(): HasMany
    {
        return $this->hasMany(Checklist::class)->orderBy('position');
    }

    public function comments(): HasMany
    {
        return $this->hasMany(Comment::class)->latest();
    }

    public function attachments(): HasMany
    {
        return $this->hasMany(Attachment::class)->latest();
    }

    public function activities(): HasMany
    {
        return $this->hasMany(Activity::class)->latest();
    }

    /**
     * Cards that must be completed before THIS card can be completed.
     */
    public function dependencies(): BelongsToMany
    {
        return $this->belongsToMany(
            Card::class,
            'card_dependencies',
            'card_id',
            'depends_on_card_id'
        )->withTimestamps();
    }

    /**
     * Cards that are waiting on THIS card.
     */
    public function dependents(): BelongsToMany
    {
        return $this->belongsToMany(
            Card::class,
            'card_dependencies',
            'depends_on_card_id',
            'card_id'
        )->withTimestamps();
    }

    public function hasIncompleteDependencies(): bool
    {
        return $this->dependencies()
            ->where('status', '!=', 'done')
            ->exists();
    }
}
