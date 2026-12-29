import { DataType, Table } from '../../lib';
import { SortDirection, SortingMode } from '../../lib/enums';

const dataArray = [
    { id: 1, name: 'Mike Wazowski', score: 80, passed: true, faculty: 'Economics' },
    { id: 2, name: 'Billi Bob', score: 55, passed: false, faculty: 'Engineering' },
    { id: 3, name: 'Tom Williams', score: 45, passed: false, faculty: 'Engineering' },
    { id: 4, name: 'Kurt Cobain', score: 75, passed: true, faculty: 'Economics' },
    { id: 5, name: 'Marshall Bruce', score: 77, passed: true, faculty: 'Mathematics' },
    { id: 6, name: 'Sunny Fox', score: 33, passed: false, faculty: 'Mathematics' },
    { id: 7, name: 'Alex Brzowsky', score: 80, passed: true, faculty: 'Engineering' },
    { id: 8, name: 'Anna Smith', score: 75, passed: true, faculty: 'Economics' },
];

const SortingMultipleDemo = () => {
    return (
        <Table
            columns={[
                {
                    dataType: DataType.String,
                    key: 'faculty',
                    sortDirection: SortDirection.Ascend,
                    sortIndex: 1,
                    title: 'Faculty',
                },
                {
                    dataType: DataType.Number,
                    key: 'score',
                    sortDirection: SortDirection.Descend,
                    sortIndex: 2,
                    title: 'Score',
                },
                {
                    dataType: DataType.String,
                    key: 'name',
                    title: 'Name',
                },
                {
                    dataType: DataType.Boolean,
                    key: 'passed',
                    title: 'Passed',
                },
            ]}
            data={dataArray}
            rowKeyField={'id'}
            sortingMode={SortingMode.MultipleTripleState}
        />
    );
};

export default SortingMultipleDemo;
