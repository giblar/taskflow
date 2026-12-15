<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Automation extends Model
{
    use HasFactory;

    public const TRIGGER_CARD_MOVED_TO_LIST = 'card_moved_to_list';
    public const TRIGGER_CARD_ASSIGNED = 'card_assigned';
    public const TRIGGER_CARD_OVERDUE = 'card_overdue';
    public const TRIGGER_CARD_CREATED = 'card_created';

    public const ACTION_MARK_COMPLETED = 'mark_completed';
    public const ACTION_MARK_OVERDUE = 'mark_overdue';
    public const ACTION_NOTIFY_ASSIGNEE = 'notify_assignee';
    public const ACTION_NOTIFY_REVIEWERS = 'notify_reviewers';
    public const ACTION_SET_PRIORITY = 'set_priority';

    protected $fillable = [
        'workspace_id',
        'board_id',
        'created_by',
        'name',
        'trigger_type',
        'trigger_config',
        'action_type',
        'action_config',
        'is_active',
        'runs_count',
        'last_run_at',
    ];

    protected function casts(): array
    {
        return [
            'trigger_config' => 'array',
            'action_config' => 'array',
            'is_active' => 'boolean',
            'runs_count' => 'integer',
            'last_run_at' => 'datetime',
        ];
    }

    public function workspace(): BelongsTo
    {
        return $this->belongsTo(Workspace::class);
    }

    public function board(): BelongsTo
    {
        return $this->belongsTo(Board::class);
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}
