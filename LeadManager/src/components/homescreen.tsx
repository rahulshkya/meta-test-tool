import {View, Text} from 'react-native';
import {SafeAreaView, SafeAreaProvider} from 'react-native-safe-area-context';

const ViewBoxesWithColorAndText = () => {
  return (
    <SafeAreaProvider>
      <SafeAreaView style={{flexDirection: 'row'}}>
        <View style={{height: 100, backgroundColor: 'blue', flex: 0.2}} />
        <View style={{height: 100, backgroundColor: 'red', flex: 0.4}} />
        <View style={{height: 100, backgroundColor: 'green', flex: 0.4}} />
        <View style={{height: 100, backgroundColor: 'yellow', flex: 0.2}} />
        <View style={{ gap: 8, marginTop: 16, alignItems: 'center' }}>

    <View
     
      style={{ backgroundColor: '#27272a', padding: 12, borderRadius: 8 }}
    >
      <Text style={{ color: '#fff' }}>Meta Lead Ads Dashboard</Text>
    </View>

</View>
      </SafeAreaView>
    </SafeAreaProvider>
  );
};

export default ViewBoxesWithColorAndText;