-- Important dates are stored as encrypted vault items in "reminders".

alter table public.vault_items
  drop constraint vault_items_collection_check,
  add constraint vault_items_collection_check check (collection in (
    'documents', 'vehicles', 'bankAccounts', 'debitCards', 'creditCards', 'credentials',
    'contacts', 'notes', 'holdings', 'reminders', 'shares', 'profile', 'preferences'
  ));
