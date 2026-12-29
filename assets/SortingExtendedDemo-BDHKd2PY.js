var e=`import { DataType, Table } from '../../lib';
import { SortDirection, SortingMode } from '../../lib/enums';

import { FC } from 'react';

const dataArray = [
    { id: 1, name: 'Mike Wazowski', score: 80, passed: true, faculty: 'Economics' },
    { id: 2, name: 'Billi Bob', score: 55, passed: false, faculty: 'Engineering' },
    { id: 3, name: 'Tom Williams', score: 45, passed: false, faculty: 'Engineering' },
    { id: 4, name: 'Kurt Cobain', score: 75, passed: true, faculty: 'Economics' },
    { id: 5, name: 'Marshall Bruce', score: 77, passed: true, faculty: 'Mathematics' },
    { id: 6, name: 'Sunny Fox', score: 33, passed: false, faculty: 'Mathematics' },
];

const SortingExtendedDemo: FC = () => {
    return (
        <Table
            columns={[
                {
                    dataType: DataType.String,
                    key: 'name',
                    title: 'Name',
                },
                {
                    dataType: DataType.Number,
                    key: 'score',
                    sortDirection: SortDirection.Ascend,
                    title: 'Score',
                },
                {
                    dataType: DataType.String,
                    key: 'faculty',
                    title: 'Faculty',
                },
                {
                    dataType: DataType.Boolean,
                    isSortable: false,
                    key: 'passed',
                    title: 'Passed (always first)',
                },
            ]}
            data={dataArray}
            // gets the rows sorted by the column: the passed ones stay at the top with any sorting
            extendedSort={(data) => [...data.filter(d => d.passed), ...data.filter(d => !d.passed)]}
            rowKeyField={'id'}
            sortingMode={SortingMode.Single}
        />
    );
};

export default SortingExtendedDemo;
`;export{e as default};