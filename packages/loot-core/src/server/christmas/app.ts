// ktn: server side of the Christmas Shopping page (docs/ktn/christmas.md).
import { v4 as uuidv4 } from 'uuid';

import { createApp } from '#server/app';
import * as db from '#server/db';
import { mutator } from '#server/mutators';
import * as sheet from '#server/sheet';
import { undoable } from '#server/undo';
import { normalizeUrl } from '#shared/christmas';
import * as monthUtils from '#shared/months';
import type {
  ChristmasBudgetMonth,
  GiftIdeaEntity,
  GiftPersonEntity,
} from '#types/models';

type IdeaCreateInput = Pick<GiftIdeaEntity, 'category' | 'title'> &
  Partial<
    Pick<
      GiftIdeaEntity,
      | 'url'
      | 'note'
      | 'amount'
      | 'added_by'
      | 'bought_year'
      | 'paid'
      | 'transaction_id'
    >
  >;

type IdeaUpdateInput = Pick<GiftIdeaEntity, 'id'> &
  Partial<
    Pick<
      GiftIdeaEntity,
      | 'title'
      | 'url'
      | 'note'
      | 'amount'
      | 'bought_year'
      | 'paid'
      | 'transaction_id'
    >
  >;

type PersonSaveInput = Pick<GiftPersonEntity, 'id'> &
  Partial<Pick<GiftPersonEntity, 'included' | 'done_year'>>;

function requireTitle(title: string | undefined) {
  const trimmed = title?.trim();
  if (!trimmed) {
    throw new Error('A gift idea needs a name');
  }
  return trimmed;
}

async function createIdea(input: IdeaCreateInput) {
  if (!input.category) {
    throw new Error('A gift idea needs a person');
  }

  const id = uuidv4();
  await db.insertWithSchema('gift_ideas', {
    id,
    category: input.category,
    title: requireTitle(input.title),
    url: normalizeUrl(input.url),
    note: input.note?.trim() || null,
    amount: input.amount ?? null,
    // Naming a purchase creates the idea already bought and matched to it.
    bought_year: input.bought_year ?? null,
    paid: input.paid ?? null,
    transaction_id: input.transaction_id ?? null,
    added_by: input.added_by ?? null,
    created_at: new Date().toISOString(),
  });
  return id;
}

// Only the fields present in `input` are written, so two people editing
// different fields of the same idea do not overwrite each other.
async function updateIdea(input: IdeaUpdateInput) {
  if (!input.id) {
    throw new Error('Gift idea id is required');
  }

  const fields: Partial<GiftIdeaEntity> = { id: input.id };
  if (input.title !== undefined) {
    fields.title = requireTitle(input.title);
  }
  if (input.url !== undefined) {
    fields.url = normalizeUrl(input.url);
  }
  if (input.note !== undefined) {
    fields.note = input.note?.trim() || null;
  }
  if (input.amount !== undefined) {
    fields.amount = input.amount;
  }
  if (input.bought_year !== undefined) {
    fields.bought_year = input.bought_year;
  }
  if (input.paid !== undefined) {
    fields.paid = input.paid;
  }
  if (input.transaction_id !== undefined) {
    fields.transaction_id = input.transaction_id;
  }

  await db.updateWithSchema('gift_ideas', fields);
}

async function deleteIdea(id: GiftIdeaEntity['id']) {
  await db.delete_('gift_ideas', id);
}

// A person's row is keyed by category id and created on first use.
async function savePerson(input: PersonSaveInput) {
  if (!input.id) {
    throw new Error('Category id is required');
  }

  const fields: Partial<GiftPersonEntity> = { id: input.id };
  if (input.included !== undefined) {
    fields.included = input.included;
  }
  if (input.done_year !== undefined) {
    fields.done_year = input.done_year;
  }

  const existing = await db.first<Pick<db.DbGiftPerson, 'id'>>(
    'SELECT id FROM gift_people WHERE id = ?',
    [input.id],
  );
  if (existing) {
    await db.updateWithSchema('gift_people', fields);
  } else {
    await db.insertWithSchema('gift_people', fields);
  }
}

function cellAmount(sheetName: string, name: string): number {
  // The loose read does not create a cell for a month that has no sheet.
  const value = sheet.get().getCellValueLoose(sheetName, name);
  return typeof value === 'number' ? value : 0;
}

// Budgeted amount and balance of each category for every month of a year.
// A month's balance already carries earlier months forward.
async function budgetYear({
  year,
  categoryIds,
}: {
  year: number;
  categoryIds: string[];
}): Promise<Record<string, ChristmasBudgetMonth[]>> {
  const months = monthUtils.rangeInclusive(`${year}-01`, `${year}-12`);
  const result: Record<string, ChristmasBudgetMonth[]> = {};

  for (const id of categoryIds) {
    result[id] = months.map(month => {
      const sheetName = monthUtils.sheetForMonth(month);
      return {
        month,
        budgeted: cellAmount(sheetName, `budget-${id}`),
        balance: cellAmount(sheetName, `leftover-${id}`),
      };
    });
  }

  return result;
}

export type ChristmasHandlers = {
  'christmas/idea-create': typeof createIdea;
  'christmas/idea-update': typeof updateIdea;
  'christmas/idea-delete': typeof deleteIdea;
  'christmas/person-save': typeof savePerson;
  'christmas/budget-year': typeof budgetYear;
};

export const app = createApp<ChristmasHandlers>();

app.method('christmas/idea-create', mutator(undoable(createIdea)));
app.method('christmas/idea-update', mutator(undoable(updateIdea)));
app.method('christmas/idea-delete', mutator(undoable(deleteIdea)));
app.method('christmas/person-save', mutator(undoable(savePerson)));
app.method('christmas/budget-year', budgetYear);
