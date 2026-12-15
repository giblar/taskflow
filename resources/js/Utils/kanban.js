/**
 * Pure Kanban state helpers for drag-and-drop card movement & list reordering.
 */

export function findListByCardId(lists, cardId) {
    return lists.find((l) => l.cards.some((c) => c.id === cardId)) || null;
}

export function moveCardInLists(lists, cardId, targetListId, targetIndex) {
    const sourceList = findListByCardId(lists, cardId);
    if (!sourceList) return lists;

    const movingCard = sourceList.cards.find((c) => c.id === cardId);
    if (!movingCard) return lists;

    return lists.map((list) => {
        if (list.id === sourceList.id && list.id === targetListId) {
            const without = list.cards.filter((c) => c.id !== cardId);
            const clamped = Math.max(0, Math.min(targetIndex, without.length));
            const nextCards = [...without];
            nextCards.splice(clamped, 0, { ...movingCard, list_id: targetListId });
            return {
                ...list,
                cards: nextCards.map((c, idx) => ({ ...c, position: idx })),
            };
        }

        if (list.id === sourceList.id) {
            return {
                ...list,
                cards: list.cards
                    .filter((c) => c.id !== cardId)
                    .map((c, idx) => ({ ...c, position: idx })),
            };
        }

        if (list.id === targetListId) {
            const without = list.cards.filter((c) => c.id !== cardId);
            const clamped = Math.max(0, Math.min(targetIndex, without.length));
            const nextCards = [...without];
            nextCards.splice(clamped, 0, { ...movingCard, list_id: targetListId });
            return {
                ...list,
                cards: nextCards.map((c, idx) => ({ ...c, position: idx })),
            };
        }

        return list;
    });
}

export function reorderLists(lists, activeListId, overListId) {
    const oldIndex = lists.findIndex((l) => l.id === activeListId);
    const newIndex = lists.findIndex((l) => l.id === overListId);
    if (oldIndex === -1 || newIndex === -1 || oldIndex === newIndex) {
        return lists;
    }

    const updated = [...lists];
    const [moved] = updated.splice(oldIndex, 1);
    updated.splice(newIndex, 0, moved);
    return updated.map((l, idx) => ({ ...l, position: idx }));
}
