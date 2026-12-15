import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import PressableButton from '../Components/ui/PressableButton';
import BrutalInput from '../Components/ui/BrutalInput';
import CommandPalette from '../Components/command/CommandPalette';
import { moveCardInLists, reorderLists } from '../Utils/kanban';

describe('PressableButton', () => {
    it('renders children, triggers onClick, and shows loading & saved states', () => {
        const onClick = vi.fn();
        const { rerender } = render(<PressableButton onClick={onClick}>Save Task</PressableButton>);

        const btn = screen.getByRole('button', { name: /save task/i });
        expect(btn).toHaveClass('brutal-btn');
        fireEvent.click(btn);
        expect(onClick).toHaveBeenCalledTimes(1);

        rerender(<PressableButton loading>Save Task</PressableButton>);
        expect(screen.getByRole('button')).toBeDisabled();
        expect(screen.getByText(/working/i)).toBeInTheDocument();

        rerender(<PressableButton saved>Save Task</PressableButton>);
        expect(screen.getByText('Saved ✓')).toBeInTheDocument();
    });
});

describe('BrutalInput', () => {
    it('displays validation error state with aria-invalid and alert message', () => {
        render(
            <BrutalInput
                label="Task Title"
                name="title"
                value=""
                onChange={() => {}}
                error="Title is required"
            />
        );

        const input = screen.getByLabelText(/task title/i);
        expect(input).toHaveAttribute('aria-invalid', 'true');
        expect(input).toHaveClass('brutal-input-error');
        expect(screen.getByRole('alert')).toHaveTextContent('Title is required');
    });
});

describe('CommandPalette', () => {
    beforeEach(() => {
        global.fetch = vi.fn().mockResolvedValue({
            ok: true,
            json: async () => ({
                boards: [{ type: 'board', id: 1, title: 'Roadmap', subtitle: 'HQ', url: '/workspaces/1/boards/1' }],
                cards: [{ type: 'card', id: 9, title: 'Ship Auth', subtitle: 'Roadmap · todo', url: '/workspaces/1/boards/1?card=9' }],
            }),
        });
    });

    it('opens, shows results, navigates with Enter, and closes on Escape', async () => {
        const onClose = vi.fn();
        const onNavigate = vi.fn();

        render(
            <CommandPalette
                open={true}
                onClose={onClose}
                workspaceId={1}
                onNavigate={onNavigate}
            />
        );

        const input = screen.getByPlaceholderText(/search tasks, boards/i);
        await waitFor(() => expect(screen.getByText('Ship Auth')).toBeInTheDocument());

        fireEvent.keyDown(input, { key: 'Enter' });
        expect(onNavigate).toHaveBeenCalledWith('/workspaces/1/boards/1?card=9');
        expect(onClose).toHaveBeenCalled();

        fireEvent.keyDown(input, { key: 'Escape' });
        expect(onClose).toHaveBeenCalledTimes(2);
    });
});

describe('Kanban drag-and-drop utilities', () => {
    const sampleLists = [
        {
            id: 1,
            name: 'To Do',
            position: 0,
            cards: [
                { id: 10, list_id: 1, title: 'A', position: 0 },
                { id: 11, list_id: 1, title: 'B', position: 1 },
            ],
        },
        {
            id: 2,
            name: 'Done',
            position: 1,
            cards: [{ id: 12, list_id: 2, title: 'C', position: 0 }],
        },
    ];

    it('moves a card across lists and updates positions cleanly', () => {
        const updated = moveCardInLists(sampleLists, 10, 2, 0);
        expect(updated[0].cards.map((c) => c.id)).toEqual([11]);
        expect(updated[0].cards[0].position).toBe(0);
        expect(updated[1].cards.map((c) => c.id)).toEqual([10, 12]);
        expect(updated[1].cards[0].list_id).toBe(2);
        expect(updated[1].cards[0].position).toBe(0);
        expect(updated[1].cards[1].position).toBe(1);
    });

    it('reorders lists and recalculates list positions', () => {
        const reordered = reorderLists(sampleLists, 2, 1);
        expect(reordered.map((l) => l.id)).toEqual([2, 1]);
        expect(reordered.map((l) => l.position)).toEqual([0, 1]);
    });
});
