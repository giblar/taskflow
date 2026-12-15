<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('cards', function (Blueprint $table) {
            $table->id();
            $table->foreignId('board_id')->constrained()->cascadeOnDelete();
            $table->foreignId('list_id')->constrained('lists')->cascadeOnDelete();
            $table->foreignId('created_by')->constrained('users')->cascadeOnDelete();
            $table->string('title');
            $table->text('description')->nullable();
            $table->string('priority', 20)->default('medium'); // low, medium, high, urgent
            $table->string('status', 30)->default('todo'); // backlog, todo, in_progress, in_review, done
            $table->unsignedInteger('position')->default(0);
            $table->date('start_date')->nullable();
            $table->timestamp('due_date')->nullable();
            $table->timestamp('completed_at')->nullable();
            $table->boolean('is_overdue')->default(false);
            $table->boolean('is_archived')->default(false);
            $table->timestamps();
            $table->softDeletes();

            $table->index(['list_id', 'position']);
            $table->index(['board_id', 'status']);
            $table->index(['board_id', 'due_date']);
            $table->index('priority');
        });

        Schema::create('card_members', function (Blueprint $table) {
            $table->id();
            $table->foreignId('card_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->timestamps();

            $table->unique(['card_id', 'user_id']);
        });

        Schema::create('labels', function (Blueprint $table) {
            $table->id();
            $table->foreignId('workspace_id')->constrained()->cascadeOnDelete();
            $table->foreignId('board_id')->nullable()->constrained()->cascadeOnDelete();
            $table->string('name', 60);
            $table->string('color', 20)->default('#A855F7');
            $table->timestamps();

            $table->unique(['workspace_id', 'board_id', 'name']);
        });

        Schema::create('card_labels', function (Blueprint $table) {
            $table->id();
            $table->foreignId('card_id')->constrained()->cascadeOnDelete();
            $table->foreignId('label_id')->constrained()->cascadeOnDelete();
            $table->timestamps();

            $table->unique(['card_id', 'label_id']);
        });

        Schema::create('card_dependencies', function (Blueprint $table) {
            $table->id();
            $table->foreignId('card_id')->constrained('cards')->cascadeOnDelete();
            $table->foreignId('depends_on_card_id')->constrained('cards')->cascadeOnDelete();
            $table->timestamps();

            $table->unique(['card_id', 'depends_on_card_id']);
            $table->index('depends_on_card_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('card_dependencies');
        Schema::dropIfExists('card_labels');
        Schema::dropIfExists('labels');
        Schema::dropIfExists('card_members');
        Schema::dropIfExists('cards');
    }
};
