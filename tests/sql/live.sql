\set ON_ERROR_STOP on
insert into present3k_private.facilitators values ('11111111-1111-4111-8111-111111111111');
set role authenticated;
select set_config('request.jwt.claim.sub','11111111-1111-4111-8111-111111111111',false);
select public.p3k_create_room('{"slides":[{"id":"d","title":"Discuss","type":"discussion","identityMode":"anonymous"},{"id":"r","title":"Reveal","type":"reveal","revealSteps":"secret answer","imageUrl":"https://example.com/answer.png"}]}'::jsonb)->>'roomCode' as code \gset
select set_config('p3k.test_code',:'code',false);
reset role;
set role anon;
select set_config('request.jwt.claim.sub','',false);
do $$
declare c text:=current_setting('p3k.test_code'); p uuid:='33333333-3333-4333-8333-333333333333'; s jsonb;
begin
 s:=public.p3k_join_room(c,p);
 if s ? 'notes' or s->'slide'->>'id'<>'d' or s->>'count'<>'1' then raise exception 'Bad join projection'; end if;
 begin perform public.p3k_teacher_state(c);raise exception 'Anon teacher access allowed';exception when insufficient_privilege then null;end;
 begin perform count(*) from present3k_private.rooms;raise exception 'Direct access allowed';exception when insufficient_privilege then null;end;
 if not public.p3k_respond(c,p,'d','Test response','Ignored name') then raise exception 'Submit failed';end if;
end $$;
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub','11111111-1111-4111-8111-111111111111',false);
do $$
declare c text:=current_setting('p3k.test_code'); s jsonb; n jsonb; id uuid;
begin
 s:=public.p3k_teacher_state(c);n:=s->'notes'->0;id:=(n->>'id')::uuid;
 if n->>'content'<>'Test response' or n->>'hidden'<>'true' or n->>'isAnonymous'<>'true' or n->>'displayName' is not null then raise exception 'Bad moderation defaults';end if;
 s:=public.p3k_moderate(c,id,false,true);
 if s->'notes'->0->>'hidden'<>'false' or s->'notes'->0->>'pinned'<>'true' then raise exception 'Moderation failed';end if;
 perform public.p3k_control(c,1,true,false);
end $$;
reset role;
set role anon;
select set_config('request.jwt.claim.sub','',false);
do $$
declare c text:=current_setting('p3k.test_code'); p uuid:='33333333-3333-4333-8333-333333333333'; s jsonb;
begin
 s:=public.p3k_student_state(c,p);
 if s->'slide'->>'id'<>'r' or s->'slide' ? 'revealSteps' or s->'slide' ? 'imageUrl' or s ? 'notes' then raise exception 'Hidden answer leaked';end if;
 begin perform public.p3k_respond(c,p,'d','Stale','');raise exception 'Stale submit allowed';exception when raise_exception then if sqlerrm='Stale submit allowed' then raise;end if;end;
end $$;
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub','22222222-2222-4222-8222-222222222222',false);
do $$
declare c text:=current_setting('p3k.test_code');
begin
 begin perform public.p3k_teacher_state(c);raise exception 'Other owner access allowed';exception when raise_exception then if sqlerrm='Other owner access allowed' then raise;end if;end;
 begin perform public.p3k_create_room('{"slides":[{"id":"d","title":"X","type":"title"}]}'::jsonb);raise exception 'Unapproved facilitator allowed';exception when raise_exception then if sqlerrm='Unapproved facilitator allowed' then raise;end if;end;
end $$;
select set_config('request.jwt.claim.sub','11111111-1111-4111-8111-111111111111',false);
select public.p3k_control(current_setting('p3k.test_code'),1,false,true)->>'status' as final_status;
reset role;
set role anon;
select set_config('request.jwt.claim.sub','',false);
do $$
declare s jsonb;
begin
 s:=public.p3k_student_state(current_setting('p3k.test_code'),'33333333-3333-4333-8333-333333333333');
 if s->>'status'<>'ended' or s->>'submissionsOpen'<>'false' then raise exception 'End session failed';end if;
end $$;
reset role;
