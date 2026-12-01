-- Wallets, cash, mutual funds and stocks are stored as encrypted vault items in "holdings".

alter table public.vault_items
  drop constraint vault_items_collection_check,
  add constraint vault_items_collection_check check (collection in (
    'documents', 'vehicles', 'bankAccounts', 'debitCards', 'creditCards', 'credentials',
    'contacts', 'notes', 'holdings', 'shares', 'profile', 'preferences'
  ));
