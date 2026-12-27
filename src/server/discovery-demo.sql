-- Only enrich the built-in demo images. Leave user-created and edited listings intact.
update listings l set details=jsonb_build_object('campus',case right(owner::text,1)
when '1' then 'Ayazağa' when '2' then 'Güney Kampüs' when '3' then 'Ankara' else 'Yunus Emre' end)
||case when media[1]='/3.webp' then '{"course":"MAT101","notes":"Altı çizili"}'::jsonb else '{}'::jsonb end
where details='{}' and media[1] like '/%.webp';
