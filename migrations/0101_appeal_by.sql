-- The last day to appeal, kept with the letters. Before, it was counted again each time from the time of sending.
-- For letters that are out, this keeps the day that their email named.
alter table approval add column appeal_by text;
update approval set appeal_by = date(sent_at, '+' || coalesce((select appeal_days from department d where d.workspace_id = approval.workspace_id), 7) || ' days') where sent_at is not null;
