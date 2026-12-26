// PROTOTYPE #1889, the chosen design: no staff form at all. Each part of an expanded organization opens its own small editor where it already sits.
import { useState } from 'react';
import { Box, Button, MenuItem, TextField } from '@mui/material';
import { Reply } from '../Prototype1890/store';
import { Stack } from '../Prototype1888/parts';
import { CaseStudySection, Election, Organization } from '../Prototype1888/VariantD';
import { ElsewhereFacts, Errors, Notes, Quotes, useStaff } from './parts';
import { Target, useStaffForm } from './useStaffForm';

export const InlineEditor = ({ part, target: initial, elections = [] }: { part: 'organization' | 'election' | 'quotes'; target: Target; elections?: Reply[] }) => {
    const [target, setTarget] = useState(initial);
    const form = useStaffForm(target);
    const { setEditing, done } = useStaff();
    const { f } = form;
    const save = () => { const what = form.save(); if (what) { setEditing(''); done(`Saved. ${what}`); } };
    return <Box sx={{ bgcolor: '#fff', border: '1px solid #02627C', borderRadius: 2, p: 2, my: 1.5 }}><Stack gap={2.5}>
        {part === 'organization' && <Organization f={f} />}
        {part === 'election' && <>{form.elsewhere && <ElsewhereFacts form={form} />}<Election f={f} />{!form.elsewhere && <CaseStudySection f={f} />}</>}
        {part === 'quotes' && <><Quotes form={form} linked={target.mode !== 'quote'} />
            {elections.length > 1 && <TextField select size='small' label='About which election?' value={target.replyId} onChange={e => setTarget({ ...target, replyId: e.target.value })}>{elections.map(r => <MenuItem key={r.id} value={r.id}>{r.election}</MenuItem>)}</TextField>}</>}
        <Notes form={form} />
        <Errors form={form} />
        <Box sx={{ display: 'flex', gap: 1 }}><Button variant='contained' disabled={!form.dirty} onClick={save}>Save</Button><Button onClick={() => setEditing('')}>Cancel</Button></Box>
    </Stack></Box>;
};
