-- Provision only the two previously public GĐ3 releases. Re-running preserves hide/rollback.
begin;
insert into editorial.series(slug) values('after-zero') on conflict do nothing;
insert into editorial.assets(id,label,video,poster,burned) values
('legacy-1','After Zero · 1','742a2f24e840c84a92c46f0fd32374dbb8e5065ebbcd8589c22aabbfc051769c','eef8975e7b61daf32efb0c0c69552ba88bb3ef5554d2e047b3175138774198d5',true),
('legacy-2','After Zero · 2','f5191b0e96bdfcd15bd3b890e093c35d6198aae5c2e2671d2c0509bbebc86eb7','eef8975e7b61daf32efb0c0c69552ba88bb3ef5554d2e047b3175138774198d5',true)
on conflict do nothing;
do $$
declare n int; target text;
begin
 for n in 1..2 loop
   insert into editorial.episodes(slug,season,episode,state,version)
     values('after-zero',1,n,'idle',1) on conflict do nothing returning id into target;
   if found then
     insert into editorial.releases(item,rev,asset,body) values(target,1,'legacy-'||n,jsonb_build_object(
       'title','After Zero','genre','Mạt thế','quarter','Đông','year',2026,
       'description','Sau Ngày Số 0, Ren Tsukishiro thức tỉnh dị năng hạng F: nghe trước 10 giây. Một mệnh lệnh khó hiểu của hệ thống dẫn cậu đến Hina Kurose và khu trú ẩn 07.',
       'name',case when n=1 then 'Tiếng gõ đầu tiên' else 'Khu trú ẩn 07' end,
       'language','Quan Thoại','rights','project','evidence','GĐ3 · docs/media-rights.md',
       'asset','legacy-'||n,'captions','burned-in','cut','GĐ3','checked',true,'expires','','scheduledAt',''));
     update editorial.episodes set live=1 where id=target;
   end if;
 end loop;
end $$;
commit;
