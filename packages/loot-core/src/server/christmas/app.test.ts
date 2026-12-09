import { aqlQuery } from '#server/aql';
import { app } from '#server/christmas/app';
import { q } from '#shared/query';
import type { GiftIdeaEntity, GiftPersonEntity } from '#types/models';

beforeEach(async () => {
  await global.emptyDatabase()();
});

async function ideas(): Promise<GiftIdeaEntity[]> {
  const { data } = await aqlQuery(q('gift_ideas').select('*'));
  return data;
}

async function people(): Promise<GiftPersonEntity[]> {
  const { data } = await aqlQuery(q('gift_people').select('*'));
  return data;
}

describe('christmas app', () => {
  describe('ideas', () => {
    it('creates an idea, tidying the name and link', async () => {
      const id = await app.handlers['christmas/idea-create']({
        category: 'deb',
        title: '  Velvet ornament set ',
        url: 'etsy.com/listing/1',
        amount: 1800,
        added_by: 'britney',
      });

      expect(await ideas()).toEqual([
        expect.objectContaining({
          id,
          category: 'deb',
          title: 'Velvet ornament set',
          url: 'https://etsy.com/listing/1',
          note: null,
          amount: 1800,
          bought_year: null,
          paid: null,
          transaction_id: null,
          added_by: 'britney',
          tombstone: false,
        }),
      ]);
      expect((await ideas())[0].created_at).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    });

    it('rejects an idea with no name or no person', async () => {
      await expect(
        app.handlers['christmas/idea-create']({ category: 'deb', title: ' ' }),
      ).rejects.toThrow('A gift idea needs a name');
      await expect(
        app.handlers['christmas/idea-create']({ category: '', title: 'Mug' }),
      ).rejects.toThrow('A gift idea needs a person');
    });

    it('updates only the fields it is given', async () => {
      const id = await app.handlers['christmas/idea-create']({
        category: 'deb',
        title: 'Mouse',
        url: 'https://example.com/mouse',
        amount: 2500,
      });

      await app.handlers['christmas/idea-update']({
        id,
        bought_year: 2026,
        paid: 2399,
      });

      expect(await ideas()).toEqual([
        expect.objectContaining({
          title: 'Mouse',
          url: 'https://example.com/mouse',
          amount: 2500,
          bought_year: 2026,
          paid: 2399,
        }),
      ]);

      // Un-buying clears both again.
      await app.handlers['christmas/idea-update']({
        id,
        bought_year: null,
        paid: null,
      });
      expect(await ideas()).toEqual([
        expect.objectContaining({ bought_year: null, paid: null }),
      ]);
    });

    it('creates an idea already bought and matched to a purchase', async () => {
      await app.handlers['christmas/idea-create']({
        category: 'deb',
        title: 'Gazing glass',
        bought_year: 2026,
        transaction_id: 'tx-1',
      });

      expect(await ideas()).toEqual([
        expect.objectContaining({
          title: 'Gazing glass',
          amount: null,
          bought_year: 2026,
          paid: null,
          transaction_id: 'tx-1',
        }),
      ]);
    });

    it('matches and unmatches a purchase without touching the cost', async () => {
      const id = await app.handlers['christmas/idea-create']({
        category: 'deb',
        title: 'Mouse',
        amount: 2500,
      });
      await app.handlers['christmas/idea-update']({
        id,
        bought_year: 2026,
        paid: 2399,
      });

      await app.handlers['christmas/idea-update']({
        id,
        transaction_id: 'tx-2',
      });
      expect(await ideas()).toEqual([
        expect.objectContaining({
          bought_year: 2026,
          paid: 2399,
          transaction_id: 'tx-2',
        }),
      ]);

      await app.handlers['christmas/idea-update']({
        id,
        transaction_id: null,
      });
      expect(await ideas()).toEqual([
        expect.objectContaining({
          bought_year: 2026,
          paid: 2399,
          transaction_id: null,
        }),
      ]);
    });

    it('rejects renaming an idea to nothing', async () => {
      const id = await app.handlers['christmas/idea-create']({
        category: 'deb',
        title: 'Mouse',
      });
      await expect(
        app.handlers['christmas/idea-update']({ id, title: '' }),
      ).rejects.toThrow('A gift idea needs a name');
    });

    it('deletes an idea', async () => {
      const id = await app.handlers['christmas/idea-create']({
        category: 'deb',
        title: 'Mouse',
      });
      await app.handlers['christmas/idea-delete'](id);
      expect(await ideas()).toEqual([]);
    });
  });

  describe('people', () => {
    it('creates the row on first use and updates it after', async () => {
      await app.handlers['christmas/person-save']({
        id: 'deb',
        done_year: 2026,
      });
      expect(await people()).toEqual([
        expect.objectContaining({ id: 'deb', included: null, done_year: 2026 }),
      ]);

      // Leaving someone out must not disturb their done mark, and vice versa.
      await app.handlers['christmas/person-save']({ id: 'deb', included: 0 });
      expect(await people()).toEqual([
        expect.objectContaining({ id: 'deb', included: 0, done_year: 2026 }),
      ]);

      await app.handlers['christmas/person-save']({
        id: 'deb',
        done_year: null,
      });
      expect(await people()).toEqual([
        expect.objectContaining({ id: 'deb', included: 0, done_year: null }),
      ]);
    });

    it('can return a person to the default', async () => {
      await app.handlers['christmas/person-save']({
        id: 'sylvie',
        included: 1,
      });
      await app.handlers['christmas/person-save']({
        id: 'sylvie',
        included: null,
      });
      expect(await people()).toEqual([
        expect.objectContaining({ id: 'sylvie', included: null }),
      ]);
    });
  });
});
